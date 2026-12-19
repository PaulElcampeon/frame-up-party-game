import { DurableObject } from 'cloudflare:workers';
import { AVATARS, BOT_ROSTER } from '../shared/avatars';
import { getCardsForGame } from '../shared/catalog';
import {
  REACTION_EMOJIS,
  type ClientMessage,
  type GameMode,
  type PackId,
  type Phase,
  type Player,
  type PromptCard,
  type ReactionEmoji,
  type RoomSettings,
  type RoomSnapshot,
  type RoundState,
  type ServerMessage,
  type SubmissionEntry,
  type SuperlativeAward,
} from '../shared/types';
import {
  getOrGeneratePromptArt,
  hashPromptKey,
  pickCpuSubmission,
  type WorkerEnv,
} from './ai-media';

interface SocketSession {
  ws: WebSocket;
  playerId: string | null;
  playerToken: string | null;
  isHostScreen: boolean;
}

interface InternalPlayer extends Player {
  token: string;
}

interface InternalRound {
  card: PromptCard;
  roundNumber: number;
  activeMode: 'bluff-shot' | 'prompt-panic' | 'caption-chaos';
  submissions: Map<string, string>; // playerId -> text
  votes: Map<string, string>; // voterPlayerId -> entryId
  laughs: Map<string, string>; // voterPlayerId -> entryId
  entries: SubmissionEntry[];
  revealIndex: number;
  roundWinnerId?: string;
  roundDeltas: Record<string, { total: number; reasons: string[] }>;
}

const DEFAULT_SETTINGS: RoomSettings = {
  mode: 'party-mix',
  packId: 'comedy-gold',
  totalRounds: 5,
  submitSeconds: 40,
  voteSeconds: 28,
  hostScreenMode: false,
  familySafe: true,
  voiceAnnouncer: true,
};

function randomId(len = 10): string {
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
  let out = '';
  for (let i = 0; i < len; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function cleanText(raw: string, maxLen: number): string {
  return raw
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

export class PartyRoom extends DurableObject<WorkerEnv> {
  private roomCode = 'ROOM';
  private phase: Phase = 'lobby';
  private phaseEndsAt: number | null = null;
  private settings: RoomSettings = { ...DEFAULT_SETTINGS };
  private players: InternalPlayer[] = [];
  private deck: PromptCard[] = [];
  private roundIndex = 0;
  private round: InternalRound | null = null;
  private awards: SuperlativeAward[] = [];
  private announcerLine: RoomSnapshot['announcerLine'] = null;
  private sessions = new Map<WebSocket, SocketSession>();
  private initialized = false;
  private botTimerGeneration = 0;

  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);

    // Internal init from worker/index.ts
    if (url.pathname === '/init' && request.method === 'POST') {
      const body = (await request.json().catch(() => ({}))) as {
        roomCode?: string;
        mode?: GameMode;
        packId?: PackId;
        quickSolo?: boolean;
      };
      if (body.roomCode) this.roomCode = body.roomCode.toUpperCase();
      if (body.mode) this.settings.mode = body.mode;
      if (body.packId) this.settings.packId = body.packId;
      if (!this.initialized) {
        this.initialized = true;
        if (body.quickSolo) {
          this.addBotInternal();
          this.addBotInternal();
          this.addBotInternal();
        }
      }
      return Response.json({ ok: true, roomCode: this.roomCode });
    }

    // Room status probe
    if (url.pathname === '/status') {
      return Response.json({
        exists: this.initialized || this.players.length > 0,
        roomCode: this.roomCode,
        phase: this.phase,
        playerCount: this.players.length,
        mode: this.settings.mode,
      });
    }

    // WebSocket upgrade
    if (request.headers.get('Upgrade')?.toLowerCase() === 'websocket') {
      const codeParam = url.searchParams.get('code');
      if (codeParam) this.roomCode = codeParam.toUpperCase();
      this.initialized = true;

      const pair = new WebSocketPair();
      const [client, server] = Object.values(pair);
      server.accept();

      const session: SocketSession = {
        ws: server,
        playerId: null,
        playerToken: null,
        isHostScreen: false,
      };
      this.sessions.set(server, session);

      server.addEventListener('message', (ev) => {
        if (typeof ev.data !== 'string') return;
        let msg: ClientMessage;
        try {
          msg = JSON.parse(ev.data) as ClientMessage;
        } catch {
          return;
        }
        void this.handleMessage(session, msg);
      });

      const onDrop = () => {
        this.handleDisconnect(session);
      };
      server.addEventListener('close', onDrop);
      server.addEventListener('error', onDrop);

      return new Response(null, { status: 101, webSocket: client });
    }

    return new Response('Not found', { status: 404 });
  }

  async alarm(): Promise<void> {
    if (!this.phaseEndsAt) return;
    if (Date.now() + 150 < this.phaseEndsAt) {
      await this.ctx.storage.setAlarm(this.phaseEndsAt);
      return;
    }

    if (this.phase === 'round-intro') {
      await this.enterSubmitPhase();
    } else if (this.phase === 'submit') {
      await this.finishSubmitPhase();
    } else if (this.phase === 'vote') {
      await this.enterRevealPhase();
    } else if (this.phase === 'reveal') {
      await this.advanceRevealOrScoreboard();
    } else if (this.phase === 'scoreboard') {
      await this.nextRoundOrPodium();
    }
  }

  private async schedulePhaseEnd(durationMs: number): Promise<void> {
    this.phaseEndsAt = Date.now() + durationMs;
    await this.ctx.storage.setAlarm(this.phaseEndsAt);
  }

  private async clearPhaseTimer(): Promise<void> {
    this.phaseEndsAt = null;
    await this.ctx.storage.deleteAlarm();
  }

  private setAnnouncer(text: string, voiceKey?: string): void {
    this.announcerLine = {
      id: randomId(8),
      text,
      voiceKey,
    };
  }

  private sendTo(ws: WebSocket, msg: ServerMessage): void {
    try {
      ws.send(JSON.stringify(msg));
    } catch {
      // Ignore closed socket
    }
  }

  private broadcastMessage(msg: ServerMessage): void {
    const raw = JSON.stringify(msg);
    for (const [ws] of this.sessions) {
      try {
        ws.send(raw);
      } catch {
        // Ignore closed socket
      }
    }
  }

  private broadcastState(): void {
    for (const [ws, session] of this.sessions) {
      const snapshot = this.buildSnapshotFor(session.playerId);
      this.sendTo(ws, { type: 'state', snapshot });
    }
  }

  private buildSnapshotFor(viewerPlayerId: string | null): RoomSnapshot {
    const publicPlayers: Player[] = this.players.map(({ token: _token, ...rest }) => rest);

    let roundSnap: RoundState | null = null;
    let mySubmissionText: string | undefined;
    let myVotedEntryId: string | undefined;
    let myLaughEntryId: string | undefined;

    if (this.round) {
      const r = this.round;
      if (viewerPlayerId) {
        mySubmissionText = r.submissions.get(viewerPlayerId);
        myVotedEntryId = r.votes.get(viewerPlayerId);
        myLaughEntryId = r.laughs.get(viewerPlayerId);
      }

      // Hide authors during 'vote' so nobody knows who wrote what!
      const isVotePhase = this.phase === 'vote';
      const visibleEntries: SubmissionEntry[] = r.entries.map((entry) => {
        if (isVotePhase) {
          return {
            ...entry,
            authorId: entry.authorId === viewerPlayerId ? viewerPlayerId : 'HIDDEN',
            isTruth: undefined,
            voterIds: [],
            laughVoterIds: [],
          };
        }
        return entry;
      });

      const sceneImageUrl =
        r.activeMode !== 'prompt-panic' ? `/api/art/card/${r.card.id}?v=2` : undefined;

      const takenByOthers = new Set<string>();
      for (const [pid, sub] of r.submissions.entries()) {
        if (pid !== viewerPlayerId) takenByOthers.add(sub.toLowerCase());
      }
      const freshSuggestions = r.card.suggestions.filter(
        (s) => !takenByOthers.has(s.toLowerCase())
      );

      roundSnap = {
        roundNumber: r.roundNumber,
        activeMode: r.activeMode,
        cardId: r.card.id,
        title: r.card.title,
        promptText: r.card.promptText,
        sceneImageUrl,
        hostQuip: r.card.hostQuip,
        suggestions: freshSuggestions.length > 0 ? freshSuggestions : r.card.suggestions,
        submittedPlayerIds: Array.from(r.submissions.keys()),
        votedPlayerIds: Array.from(r.votes.keys()),
        entries: visibleEntries,
        revealIndex: r.revealIndex,
        roundWinnerId: r.roundWinnerId,
        roundDeltas: r.roundDeltas,
      };
    }

    return {
      roomCode: this.roomCode,
      phase: this.phase,
      phaseEndsAt: this.phaseEndsAt,
      serverNow: Date.now(),
      settings: this.settings,
      players: publicPlayers,
      round: roundSnap,
      myPlayerId: viewerPlayerId,
      mySubmissionText,
      myVotedEntryId,
      myLaughEntryId,
      awards: this.awards,
      announcerLine: this.announcerLine,
    };
  }

  private getActivePlayers(): InternalPlayer[] {
    // If hostScreenMode is enabled, the host watches on the big TV screen while everyone else plays
    return this.players.filter((p) => {
      if (this.settings.hostScreenMode && p.isHost) return false;
      return p.isBot || p.connected;
    });
  }

  private ensureHostAssigned(): void {
    const connectedHumans = this.players.filter((p) => !p.isBot && p.connected);
    if (connectedHumans.length === 0) return;
    if (!connectedHumans.some((p) => p.isHost)) {
      for (const p of this.players) p.isHost = false;
      connectedHumans[0].isHost = true;
    }
  }

  private handleDisconnect(session: SocketSession): void {
    this.sessions.delete(session.ws);
    if (!session.playerId) return;

    // Check if another active tab holds this same player
    const stillConnected = Array.from(this.sessions.values()).some(
      (s) => s.playerId === session.playerId
    );
    if (stillConnected) return;

    const player = this.players.find((p) => p.id === session.playerId);
    if (player) {
      player.connected = false;
      this.ensureHostAssigned();
      this.broadcastState();
    }
  }

  private async handleMessage(session: SocketSession, msg: ClientMessage): Promise<void> {
    switch (msg.type) {
      case 'ping': {
        this.sendTo(session.ws, { type: 'pong', serverNow: Date.now() });
        return;
      }

      case 'join': {
        const cleanName = cleanText(msg.name || 'Player', 18) || 'Player';
        const validAvatar = AVATARS.some((a) => a.id === msg.avatarId)
          ? msg.avatarId
          : AVATARS[this.players.length % AVATARS.length].id;

        // Reconnect by token if present
        let player = msg.playerToken
          ? this.players.find((p) => p.token === msg.playerToken && !p.isBot)
          : undefined;

        if (player) {
          player.connected = true;
          player.name = cleanName;
          player.avatarId = validAvatar;
        } else {
          if (this.players.length >= 10) {
            this.sendTo(session.ws, { type: 'error', message: 'Room is full (max 10 players)!' });
            return;
          }
          // If an AI bot is already holding the human's chosen avatar, swap the bot to a free mascot!
          const collidingBot = this.players.find((p) => p.isBot && p.avatarId === validAvatar);
          if (collidingBot) {
            const taken = new Set(this.players.map((p) => p.avatarId));
            taken.add(validAvatar);
            const free = AVATARS.find((a) => !taken.has(a.id));
            if (free) collidingBot.avatarId = free.id;
          }
          const isFirstHuman = !this.players.some((p) => !p.isBot);
          player = {
            id: `p_${randomId(8)}`,
            token: randomId(20),
            name: cleanName,
            avatarId: validAvatar,
            isHost: isFirstHuman,
            isBot: false,
            connected: true,
            score: 0,
            streak: 0,
            fooledCount: 0,
            truthCount: 0,
            laughsReceived: 0,
            bestRoundScore: 0,
            winsCount: 0,
          };
          this.players.push(player);
          if (msg.isHostScreen && isFirstHuman) {
            this.settings.hostScreenMode = true;
          }
        }

        session.playerId = player.id;
        session.playerToken = player.token;
        session.isHostScreen = Boolean(msg.isHostScreen);
        this.ensureHostAssigned();

        this.sendTo(session.ws, {
          type: 'welcome',
          playerId: player.id,
          playerToken: player.token,
          snapshot: this.buildSnapshotFor(player.id),
        });
        this.broadcastState();
        return;
      }

      case 'update-settings': {
        const actor = this.players.find((p) => p.id === session.playerId);
        if (!actor?.isHost || this.phase !== 'lobby') return;

        const next = msg.settings;
        if (next.mode) this.settings.mode = next.mode;
        if (next.packId) this.settings.packId = next.packId;
        if (typeof next.totalRounds === 'number') {
          this.settings.totalRounds = Math.min(9, Math.max(2, Math.round(next.totalRounds)));
        }
        if (typeof next.submitSeconds === 'number') {
          this.settings.submitSeconds = Math.min(75, Math.max(20, Math.round(next.submitSeconds)));
        }
        if (typeof next.voteSeconds === 'number') {
          this.settings.voteSeconds = Math.min(45, Math.max(15, Math.round(next.voteSeconds)));
        }
        if (typeof next.hostScreenMode === 'boolean') {
          this.settings.hostScreenMode = next.hostScreenMode;
        }
        if (typeof next.familySafe === 'boolean') {
          this.settings.familySafe = next.familySafe;
        }
        if (typeof next.voiceAnnouncer === 'boolean') {
          this.settings.voiceAnnouncer = next.voiceAnnouncer;
        }
        this.broadcastState();
        return;
      }

      case 'add-bot': {
        const actor = this.players.find((p) => p.id === session.playerId);
        if (!actor?.isHost || this.phase !== 'lobby') return;
        const added = this.addBotInternal();
        if (!added) {
          this.sendTo(session.ws, { type: 'toast', text: 'Max players reached!', tone: 'warn' });
        } else {
          this.broadcastState();
        }
        return;
      }

      case 'remove-player': {
        const actor = this.players.find((p) => p.id === session.playerId);
        if (!actor?.isHost || this.phase !== 'lobby') return;
        if (msg.playerId === actor.id) return;
        this.players = this.players.filter((p) => p.id !== msg.playerId);
        this.broadcastState();
        return;
      }

      case 'start-game': {
        const actor = this.players.find((p) => p.id === session.playerId);
        if (!actor?.isHost || this.phase !== 'lobby') return;

        // Auto-add bots if fewer than 2 active players so nobody can get stuck!
        while (this.getActivePlayers().length < 2) {
          if (!this.addBotInternal()) break;
        }

        this.deck = getCardsForGame(
          this.settings.mode,
          this.settings.packId,
          this.settings.familySafe,
          this.settings.totalRounds
        );
        this.roundIndex = 0;
        this.awards = [];
        for (const p of this.players) {
          p.score = 0;
          p.streak = 0;
          p.fooledCount = 0;
          p.truthCount = 0;
          p.laughsReceived = 0;
          p.bestRoundScore = 0;
          p.winsCount = 0;
        }
        await this.startRound(0);
        return;
      }

      case 'submit-entry': {
        if (this.phase !== 'submit' || !this.round || !session.playerId) return;
        const player = this.players.find((p) => p.id === session.playerId);
        if (!player) return;
        if (this.settings.hostScreenMode && player.isHost) return;

        const text = cleanText(msg.text || '', 110);
        if (text.length < 2) {
          this.sendTo(session.ws, { type: 'toast', text: 'Write at least 2 characters!', tone: 'warn' });
          return;
        }

        // Fibbage-style check: don't allow submitting the exact real truth or a duplicate bluff!
        if (
          this.round.activeMode === 'bluff-shot' &&
          this.round.card.truthAnswer &&
          text.toLowerCase() === this.round.card.truthAnswer.toLowerCase()
        ) {
          this.sendTo(session.ws, {
            type: 'toast',
            text: 'WHOA! You guessed the real story! Write a sneaky fake instead!',
            tone: 'warn',
          });
          return;
        }
        const dupEntry = Array.from(this.round.submissions.entries()).find(
          ([pid, sub]) => pid !== player.id && sub.toLowerCase() === text.toLowerCase()
        );
        if (dupEntry) {
          const [dupPid] = dupEntry;
          const dupPlayer = this.players.find((p) => p.id === dupPid);
          if (dupPlayer?.isBot) {
            // Human always wins their idea! Seamlessly reassign the Computer player to a fresh unused prompt.
            const usedSet = new Set(
              Array.from(this.round.submissions.values()).map((s) => s.toLowerCase())
            );
            usedSet.add(text.toLowerCase());
            const freshCpuText = pickCpuSubmission({
              mode: this.round.activeMode,
              truthAnswer: this.round.card.truthAnswer,
              usedTexts: usedSet,
              suggestions: this.round.card.suggestions,
            });
            this.round.submissions.set(dupPid, freshCpuText);
          } else {
            this.sendTo(session.ws, {
              type: 'toast',
              text: 'Great minds! Another player already submitted that — add your own twist!',
              tone: 'warn',
            });
            return;
          }
        }

        this.round.submissions.set(player.id, text);
        this.broadcastState();

        await this.checkAllSubmitted();
        return;
      }

      case 'cast-vote': {
        if (this.phase !== 'vote' || !this.round || !session.playerId) return;
        const player = this.players.find((p) => p.id === session.playerId);
        if (!player) return;
        if (this.settings.hostScreenMode && player.isHost) return;

        const target = this.round.entries.find((e) => e.id === msg.entryId);
        if (!target) return;
        if (target.authorId === player.id) {
          this.sendTo(session.ws, {
            type: 'toast',
            text: 'Nice try! You cannot vote for your own entry!',
            tone: 'warn',
          });
          return;
        }

        this.round.votes.set(player.id, target.id);
        if (msg.laughEntryId) {
          const laughTarget = this.round.entries.find((e) => e.id === msg.laughEntryId);
          if (laughTarget && laughTarget.authorId !== player.id) {
            this.round.laughs.set(player.id, laughTarget.id);
          }
        }
        this.broadcastState();

        await this.checkAllVoted();
        return;
      }

      case 'send-reaction': {
        if (!session.playerId) return;
        if (!REACTION_EMOJIS.includes(msg.emoji)) return;
        const player = this.players.find((p) => p.id === session.playerId);
        if (!player) return;
        this.broadcastMessage({
          type: 'reaction',
          id: randomId(8),
          emoji: msg.emoji as ReactionEmoji,
          playerId: player.id,
          playerName: player.name,
        });
        return;
      }

      case 'advance-phase': {
        const actor = this.players.find((p) => p.id === session.playerId);
        if (!actor?.isHost) return;

        if (this.phase === 'round-intro') {
          await this.enterSubmitPhase();
        } else if (this.phase === 'submit') {
          await this.finishSubmitPhase();
        } else if (this.phase === 'vote') {
          await this.enterRevealPhase();
        } else if (this.phase === 'reveal') {
          await this.advanceRevealOrScoreboard();
        } else if (this.phase === 'scoreboard') {
          await this.nextRoundOrPodium();
        }
        return;
      }

      case 'play-again': {
        const actor = this.players.find((p) => p.id === session.playerId);
        if (!actor?.isHost) return;
        await this.clearPhaseTimer();
        this.phase = 'lobby';
        this.round = null;
        this.awards = [];
        if (!msg.keepScores) {
          for (const p of this.players) {
            p.score = 0;
            p.streak = 0;
            p.fooledCount = 0;
            p.truthCount = 0;
            p.laughsReceived = 0;
            p.bestRoundScore = 0;
            p.winsCount = 0;
          }
        }
        this.setAnnouncer('Back in the studio! Pick a new mode or rematch right now!', 'welcome');
        this.broadcastState();
        return;
      }
    }
  }

  private addBotInternal(): boolean {
    if (this.players.length >= 10) return false;
    const usedNames = new Set(this.players.map((p) => p.name));
    const usedAvatars = new Set(this.players.map((p) => p.avatarId));
    // Prefer a bot whose name AND avatar are both unused so no two contestants share a mascot!
    const candidate =
      BOT_ROSTER.find((b) => !usedNames.has(b.name) && !usedAvatars.has(b.avatarId)) ||
      BOT_ROSTER.find((b) => !usedNames.has(b.name)) ||
      BOT_ROSTER[this.players.length % BOT_ROSTER.length];
    const freeAvatar =
      !usedAvatars.has(candidate.avatarId)
        ? candidate.avatarId
        : AVATARS.find((a) => !usedAvatars.has(a.id))?.id || candidate.avatarId;
    const botNum = this.players.filter((p) => p.isBot).length + 1;
    const name = usedNames.has(candidate.name) ? `${candidate.name} #${botNum}` : candidate.name;
    this.players.push({
      id: `bot_${randomId(6)}`,
      token: `bot_${randomId(10)}`,
      name,
      avatarId: freeAvatar,
      isHost: false,
      isBot: true,
      botPersona: candidate.persona,
      connected: true,
      score: 0,
      streak: 0,
      fooledCount: 0,
      truthCount: 0,
      laughsReceived: 0,
      bestRoundScore: 0,
      winsCount: 0,
    });
    return true;
  }

  private async startRound(index: number): Promise<void> {
    const card = this.deck[index];
    if (!card) {
      await this.enterPodiumPhase();
      return;
    }

    this.roundIndex = index;
    this.round = {
      card,
      roundNumber: index + 1,
      activeMode: card.mode,
      submissions: new Map(),
      votes: new Map(),
      laughs: new Map(),
      entries: [],
      revealIndex: 0,
      roundDeltas: {},
    };

    this.phase = 'round-intro';
    const voiceKey =
      card.mode === 'bluff-shot'
        ? 'round_bluff'
        : card.mode === 'prompt-panic'
          ? 'round_prompt'
          : 'round_caption';
    const introText =
      card.mode === 'bluff-shot'
        ? `Scene ${index + 1}: BLUFF SHOT! Fool the room and hunt the truth!`
        : card.mode === 'prompt-panic'
          ? `Scene ${index + 1}: PROMPT PANIC! Live Art Studio Duel!`
          : `Scene ${index + 1}: CAPTION CHAOS! Drop your funniest punchline!`;

    this.setAnnouncer(introText, voiceKey);
    await this.schedulePhaseEnd(3600);
    this.broadcastState();
  }

  private async enterSubmitPhase(): Promise<void> {
    if (!this.round) return;
    this.phase = 'submit';
    await this.schedulePhaseEnd(this.settings.submitSeconds * 1000);
    this.broadcastState();

    // Schedule AI bots to submit creative answers
    const gen = ++this.botTimerGeneration;
    void this.runBotSubmissions(gen);
  }

  private async runBotSubmissions(gen: number): Promise<void> {
    if (!this.round) return;
    const bots = this.getActivePlayers().filter((p) => p.isBot);
    if (bots.length === 0) return;

    const usedTexts = new Set<string>(
      Array.from(this.round.submissions.values()).map((s) => s.toLowerCase())
    );

    for (let idx = 0; idx < bots.length; idx++) {
      const bot = bots[idx];
      await new Promise((r) => setTimeout(r, 950 + idx * 650));
      if (gen !== this.botTimerGeneration || this.phase !== 'submit' || !this.round) return;

      // Refresh usedTexts in case a human submitted while CPU was thinking
      for (const s of this.round.submissions.values()) usedTexts.add(s.toLowerCase());

      const text = pickCpuSubmission({
        mode: this.round.activeMode,
        truthAnswer: this.round.card.truthAnswer,
        usedTexts,
        suggestions: this.round.card.suggestions,
      });

      usedTexts.add(text.toLowerCase());
      this.round.submissions.set(bot.id, text);
      this.broadcastState();
      await this.checkAllSubmitted();
    }
  }

  private async checkAllSubmitted(): Promise<void> {
    if (this.phase !== 'submit' || !this.round) return;
    const active = this.getActivePlayers();
    const allDone = active.length > 0 && active.every((p) => this.round!.submissions.has(p.id));
    if (allDone) {
      await this.finishSubmitPhase();
    }
  }

  private async finishSubmitPhase(): Promise<void> {
    if (!this.round || (this.phase !== 'submit' && this.phase !== 'round-intro')) return;
    await this.clearPhaseTimer();

    // Fill in any non-submitting active players with a cheeky auto-bluff so the vote is always rich
    const active = this.getActivePlayers();
    const used = new Set(Array.from(this.round.submissions.values()).map((s) => s.toLowerCase()));
    for (const p of active) {
      if (!this.round.submissions.has(p.id)) {
        const spare =
          this.round.card.suggestions.find((s) => !used.has(s.toLowerCase())) ||
          'panicked and dropped their phone';
        used.add(spare.toLowerCase());
        this.round.submissions.set(p.id, spare);
      }
    }

    // Build submission entries
    const entries: SubmissionEntry[] = [];
    for (const [playerId, text] of this.round.submissions.entries()) {
      entries.push({
        id: `e_${randomId(7)}`,
        authorId: playerId,
        text,
        imageStatus: this.round.activeMode === 'prompt-panic' ? 'pending' : undefined,
        voterIds: [],
        laughVoterIds: [],
      });
    }

    // Add real truth + optional house decoy for Bluff Shot
    if (this.round.activeMode === 'bluff-shot' && this.round.card.truthAnswer) {
      entries.push({
        id: `e_truth_${randomId(5)}`,
        authorId: 'TRUTH',
        text: this.round.card.truthAnswer,
        isTruth: true,
        voterIds: [],
        laughVoterIds: [],
      });

      if (entries.length < 4) {
        const houseText =
          this.round.card.suggestions.find((s) => !used.has(s.toLowerCase())) ||
          'three raccoons in a trench coat';
        entries.push({
          id: `e_house_${randomId(5)}`,
          authorId: 'HOUSE',
          text: houseText,
          voterIds: [],
          laughVoterIds: [],
        });
      }
    }

    this.round.entries = shuffleArray(entries);

    // If Prompt Panic, invoke LIVE Cloudflare Flux AI art generation in parallel!
    if (this.round.activeMode === 'prompt-panic') {
      await this.runLiveAiPaintingPhase();
      return;
    }

    await this.enterVotePhase();
  }

  private async runLiveAiPaintingPhase(): Promise<void> {
    if (!this.round) return;
    this.phase = 'ai-painting';
    this.setAnnouncer(
      'Hold tight! Our cinema art studio is developing every player’s wild masterpiece right now!',
      'ai_painting'
    );
    this.broadcastState();

    const currentRound = this.round;

    await Promise.allSettled(
      currentRound.entries.map(async (entry) => {
        const result = await getOrGeneratePromptArt(this.env, entry.text, false);
        if (result) {
          entry.imageUrl = `/api/art/prompt/${result.hash}`;
          entry.imageStatus = 'ready';
        } else {
          const fallbackHash = await hashPromptKey(entry.text);
          entry.imageUrl = `/api/art/prompt/${fallbackHash}?title=${encodeURIComponent(entry.text.slice(0, 48))}`;
          entry.imageStatus = 'fallback';
        }
        this.broadcastState();
      })
    );

    // Short dramatic beat so players see "ALL FRAMES READY!"
    await new Promise((r) => setTimeout(r, 650));
    await this.enterVotePhase();
  }

  private async enterVotePhase(): Promise<void> {
    if (!this.round) return;
    this.phase = 'vote';

    const voiceKey =
      this.round.activeMode === 'bluff-shot'
        ? 'vote_bluff'
        : this.round.activeMode === 'prompt-panic'
          ? 'vote_gallery'
          : 'vote_caption';
    const votePrompt =
      this.round.activeMode === 'bluff-shot'
        ? 'Spot the REAL absurd story — and tap 😂 on the funniest bluff!'
        : this.round.activeMode === 'prompt-panic'
          ? 'Curtains up! Vote for the greatest AI masterpiece!'
          : 'Vote for the funniest caption and drop a 😂 laugh!';

    this.setAnnouncer(votePrompt, voiceKey);
    await this.schedulePhaseEnd(this.settings.voteSeconds * 1000);
    this.broadcastState();

    // Bots cast votes after a realistic pause
    const gen = ++this.botTimerGeneration;
    void this.runBotVotes(gen);
  }

  private async runBotVotes(gen: number): Promise<void> {
    if (!this.round) return;
    const bots = this.getActivePlayers().filter((p) => p.isBot);
    for (let i = 0; i < bots.length; i++) {
      const bot = bots[i];
      await new Promise((r) => setTimeout(r, 1200 + i * 650));
      if (gen !== this.botTimerGeneration || this.phase !== 'vote' || !this.round) return;

      const eligible = this.round.entries.filter((e) => e.authorId !== bot.id);
      if (eligible.length === 0) continue;

      let chosen = eligible[Math.floor(Math.random() * eligible.length)];
      // In Bluff Shot, give CPU players realistic ~35% truth-spotting odds so human bluffs feel fun & rewarding!
      if (this.round.activeMode === 'bluff-shot') {
        const truthEntry = eligible.find((e) => e.isTruth);
        const bluffs = eligible.filter((e) => !e.isTruth);
        if (truthEntry && bluffs.length > 0) {
          chosen = Math.random() < 0.35 ? truthEntry : bluffs[Math.floor(Math.random() * bluffs.length)];
        }
      }
      this.round.votes.set(bot.id, chosen.id);

      // Bots also sprinkle 😂 laugh reactions!
      const laughPick = eligible[Math.floor(Math.random() * eligible.length)];
      if (laughPick) this.round.laughs.set(bot.id, laughPick.id);

      this.broadcastState();
      await this.checkAllVoted();
    }
  }

  private async checkAllVoted(): Promise<void> {
    if (this.phase !== 'vote' || !this.round) return;
    const active = this.getActivePlayers();
    const allDone = active.length > 0 && active.every((p) => this.round!.votes.has(p.id));
    if (allDone) {
      await this.enterRevealPhase();
    }
  }

  private async enterRevealPhase(): Promise<void> {
    if (!this.round || this.phase === 'reveal') return;
    await this.clearPhaseTimer();

    const r = this.round;
    const deltas: Record<string, { total: number; reasons: string[] }> = {};
    const addScore = (playerId: string, pts: number, reason: string) => {
      const player = this.players.find((p) => p.id === playerId);
      if (!player) return;
      player.score += pts;
      if (!deltas[playerId]) deltas[playerId] = { total: 0, reasons: [] };
      deltas[playerId].total += pts;
      deltas[playerId].reasons.push(`+${pts} ${reason}`);
    };

    // Tally voter lists onto each entry
    for (const entry of r.entries) {
      entry.voterIds = [];
      entry.laughVoterIds = [];
      entry.pointsAwarded = 0;
    }
    for (const [voterId, entryId] of r.votes.entries()) {
      const entry = r.entries.find((e) => e.id === entryId);
      if (entry) entry.voterIds.push(voterId);
    }
    for (const [voterId, entryId] of r.laughs.entries()) {
      const entry = r.entries.find((e) => e.id === entryId);
      if (entry) entry.laughVoterIds.push(voterId);
    }

    if (r.activeMode === 'bluff-shot') {
      // Sort so player bluffs reveal first, and the REAL TRUTH reveals dramatically LAST!
      r.entries.sort((a, b) => (a.isTruth ? 1 : b.isTruth ? -1 : b.voterIds.length - a.voterIds.length));

      for (const entry of r.entries) {
        if (entry.isTruth) {
          for (const voterId of entry.voterIds) {
            const p = this.players.find((x) => x.id === voterId);
            if (!p) continue;
            p.truthCount += 1;
            p.streak += 1;
            const bonus = p.streak >= 2 ? 200 : 0;
            addScore(voterId, 1000 + bonus, bonus ? 'Truth Sniper Streak!' : 'Truth Sniper!');
          }
        } else {
          // Reset streak for fooled voters
          for (const voterId of entry.voterIds) {
            const p = this.players.find((x) => x.id === voterId);
            if (p) p.streak = 0;
          }
          if (entry.authorId !== 'HOUSE' && entry.voterIds.length > 0) {
            const author = this.players.find((x) => x.id === entry.authorId);
            if (author) author.fooledCount += entry.voterIds.length;
            const pts = entry.voterIds.length * 500;
            entry.pointsAwarded = pts;
            addScore(
              entry.authorId,
              pts,
              `Fooled ${entry.voterIds.length} ${entry.voterIds.length === 1 ? 'friend' : 'friends'}!`
            );
          }
        }

        // 😂 Best Laugh bonuses
        if (entry.authorId !== 'TRUTH' && entry.authorId !== 'HOUSE' && entry.laughVoterIds.length > 0) {
          const author = this.players.find((x) => x.id === entry.authorId);
          if (author) author.laughsReceived += entry.laughVoterIds.length;
          const pts = entry.laughVoterIds.length * 250;
          entry.pointsAwarded = (entry.pointsAwarded || 0) + pts;
          addScore(entry.authorId, pts, '😂 Comedy Gold!');
        }
      }
    } else {
      // Prompt Panic & Caption Chaos scoring:
      // Compute base vote + Comedy Gold points first so the Round Winner ALWAYS matches the top scorer!
      for (const entry of r.entries) {
        let basePts = 0;
        if (entry.voterIds.length > 0) {
          const pts = entry.voterIds.length * 600;
          basePts += pts;
          addScore(
            entry.authorId,
            pts,
            `${entry.voterIds.length} ${entry.voterIds.length === 1 ? 'vote' : 'votes'}`
          );
        }
        if (entry.laughVoterIds.length > 0) {
          const author = this.players.find((x) => x.id === entry.authorId);
          if (author) author.laughsReceived += entry.laughVoterIds.length;
          const pts = entry.laughVoterIds.length * 250;
          basePts += pts;
          addScore(entry.authorId, pts, '😂 Best Laugh');
        }
        entry.pointsAwarded = basePts;
      }

      // Sort by highest total round points (tiebreak by vote count)
      r.entries.sort(
        (a, b) =>
          (b.pointsAwarded || 0) - (a.pointsAwarded || 0) ||
          b.voterIds.length - a.voterIds.length
      );

      const topEntry = r.entries[0];
      if (topEntry && (topEntry.pointsAwarded || 0) > 0) {
        const winner = this.players.find((x) => x.id === topEntry.authorId);
        if (winner) {
          winner.winsCount += 1;
          winner.streak += 1;
        }
        r.roundWinnerId = topEntry.authorId;
        topEntry.pointsAwarded = (topEntry.pointsAwarded || 0) + 400;
        addScore(topEntry.authorId, 400, '👑 Round Crown');
      }
    }

    // Track best single-round score
    for (const [pid, delta] of Object.entries(deltas)) {
      const p = this.players.find((x) => x.id === pid);
      if (p && delta.total > p.bestRoundScore) p.bestRoundScore = delta.total;
    }

    r.roundDeltas = deltas;
    r.revealIndex = r.entries.length - 1; // Show full dramatic reveal board right away with spotlight
    this.phase = 'reveal';
    this.setAnnouncer(
      r.card.hostQuip,
      r.activeMode === 'bluff-shot' ? 'truth_found' : 'reveal_drama'
    );
    await this.schedulePhaseEnd(11000);
    this.broadcastState();
  }

  private async advanceRevealOrScoreboard(): Promise<void> {
    await this.clearPhaseTimer();
    this.phase = 'scoreboard';
    this.setAnnouncer('Check out the studio leaderboard! Who is climbing to the top?', 'scoreboard_hype');
    await this.schedulePhaseEnd(6500);
    this.broadcastState();
  }

  private async nextRoundOrPodium(): Promise<void> {
    await this.clearPhaseTimer();
    if (this.roundIndex + 1 < this.deck.length) {
      await this.startRound(this.roundIndex + 1);
    } else {
      await this.enterPodiumPhase();
    }
  }

  private async enterPodiumPhase(): Promise<void> {
    await this.clearPhaseTimer();
    this.phase = 'podium';
    this.awards = this.computeSuperlatives();
    this.setAnnouncer(
      'And the Golden Frame goes to tonight’s grand champion of chaos!',
      'podium_finale'
    );
    this.broadcastState();
  }

  private computeSuperlatives(): SuperlativeAward[] {
    const active = [...this.players].filter((p) => !(this.settings.hostScreenMode && p.isHost));
    if (active.length === 0) return [];
    const awards: SuperlativeAward[] = [];

    const topFooler = [...active].sort((a, b) => b.fooledCount - a.fooledCount)[0];
    if (topFooler && topFooler.fooledCount > 0) {
      awards.push({
        id: 'master-bluffer',
        title: 'Master Gaslighter',
        emoji: '🎭',
        playerId: topFooler.id,
        playerName: topFooler.name,
        avatarId: topFooler.avatarId,
        description: `Fooled ${topFooler.fooledCount} ${topFooler.fooledCount === 1 ? 'player' : 'players'} with outrageous lies.`,
      });
    }

    const topTruth = [...active].sort((a, b) => b.truthCount - a.truthCount)[0];
    if (topTruth && topTruth.truthCount > 0) {
      awards.push({
        id: 'truth-sniper',
        title: 'Truth Sniper',
        emoji: '🎯',
        playerId: topTruth.id,
        playerName: topTruth.name,
        avatarId: topTruth.avatarId,
        description: `Spotted the real absurd story ${topTruth.truthCount} ${topTruth.truthCount === 1 ? 'time' : 'times'}.`,
      });
    }

    const topLaugh = [...active].sort((a, b) => b.laughsReceived - a.laughsReceived)[0];
    if (topLaugh && topLaugh.laughsReceived > 0) {
      awards.push({
        id: 'comedy-gold',
        title: 'Crowd Favorite',
        emoji: '😂',
        playerId: topLaugh.id,
        playerName: topLaugh.name,
        avatarId: topLaugh.avatarId,
        description: `Collected ${topLaugh.laughsReceived} Best Laugh awards from the room.`,
      });
    }

    const topExplosion = [...active].sort((a, b) => b.bestRoundScore - a.bestRoundScore)[0];
    if (topExplosion && topExplosion.bestRoundScore > 0) {
      awards.push({
        id: 'clutch-king',
        title: 'Clutch Legend',
        emoji: '⚡',
        playerId: topExplosion.id,
        playerName: topExplosion.name,
        avatarId: topExplosion.avatarId,
        description: `Dropped a massive +${topExplosion.bestRoundScore.toLocaleString()} pts in a single round!`,
      });
    }

    return awards;
  }
}
