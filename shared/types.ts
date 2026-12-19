export type GameMode = 'bluff-shot' | 'prompt-panic' | 'caption-chaos' | 'party-mix';

export type PackId = 'comedy-gold' | 'everyday-chaos' | 'sci-fi-weird' | 'family-fun';

export type Phase =
  | 'lobby'
  | 'round-intro'
  | 'submit'
  | 'ai-painting'
  | 'vote'
  | 'reveal'
  | 'scoreboard'
  | 'podium';

export type ReactionEmoji = '😂' | '🔥' | '💀' | '🤯' | '👏' | '👑';

export const REACTION_EMOJIS: ReactionEmoji[] = ['😂', '🔥', '💀', '🤯', '👏', '👑'];

export interface AvatarDef {
  id: string;
  name: string;
  tagline: string;
  emoji: string;
  color: string;
  accent: string;
  imagePrompt: string;
}

export interface Player {
  id: string;
  name: string;
  avatarId: string;
  isHost: boolean;
  isBot: boolean;
  botPersona?: string;
  connected: boolean;
  score: number;
  streak: number;
  // Stats for superlative awards on the podium
  fooledCount: number;
  truthCount: number;
  laughsReceived: number;
  bestRoundScore: number;
  winsCount: number;
}

export interface RoomSettings {
  mode: GameMode;
  packId: PackId;
  totalRounds: number;
  submitSeconds: number;
  voteSeconds: number;
  hostScreenMode: boolean; // TV / Big Screen host who watches without playing (optional)
  familySafe: boolean;
  voiceAnnouncer: boolean;
}

export interface PromptCard {
  id: string;
  packId: PackId;
  mode: 'bluff-shot' | 'prompt-panic' | 'caption-chaos';
  familySafe: boolean;
  title: string;
  /** For bluff-shot: headline with _____ blank. For caption-chaos: comic/news framing. For prompt-panic: the absurd art brief. */
  promptText: string;
  /** Visual description sent to Cloudflare Flux for bluff-shot & caption-chaos. */
  imagePrompt?: string;
  /** The real absurd truth for bluff-shot. */
  truthAnswer?: string;
  /** Fallback decoy / bot answers & inspiration chips. */
  suggestions: string[];
  /** Fun announcer quip read or displayed on reveal. */
  hostQuip: string;
}

export interface SubmissionEntry {
  id: string;
  authorId: string; // 'TRUTH' for the real answer in bluff-shot, or playerId, or 'HOUSE' for house decoy
  text: string;
  imageUrl?: string; // Used in prompt-panic when Cloudflare Flux paints each player's prompt
  imageStatus?: 'pending' | 'ready' | 'fallback';
  voterIds: string[]; // Players who voted for this entry
  laughVoterIds: string[]; // Players who tapped 😂 Best Laugh on this entry
  isTruth?: boolean;
  pointsAwarded?: number;
}

export interface RoundState {
  roundNumber: number;
  activeMode: 'bluff-shot' | 'prompt-panic' | 'caption-chaos';
  cardId: string;
  title: string;
  promptText: string;
  sceneImageUrl?: string; // Pre-warmed / on-demand Flux illustration for bluff-shot & caption-chaos
  hostQuip: string;
  suggestions: string[]; // 3 quick-inspire ideas for players who want inspiration
  submittedPlayerIds: string[];
  votedPlayerIds: string[];
  entries: SubmissionEntry[]; // Populated on vote/reveal (anonymized authorId during 'vote'!)
  revealIndex: number; // Which entry is currently spotlighted during 'reveal'
  roundWinnerId?: string;
  roundDeltas: Record<string, { total: number; reasons: string[] }>;
}

export interface SuperlativeAward {
  id: string;
  title: string;
  emoji: string;
  playerId: string;
  playerName: string;
  avatarId: string;
  description: string;
}

export interface RoomSnapshot {
  roomCode: string;
  phase: Phase;
  phaseEndsAt: number | null;
  serverNow: number;
  settings: RoomSettings;
  players: Player[];
  round: RoundState | null;
  myPlayerId: string | null;
  mySubmissionText?: string;
  myVotedEntryId?: string;
  myLaughEntryId?: string;
  awards: SuperlativeAward[];
  announcerLine: {
    id: string;
    text: string;
    voiceKey?: string;
  } | null;
}

// Client -> Server WebSocket messages
export type ClientMessage =
  | { type: 'join'; name: string; avatarId: string; playerToken?: string; isHostScreen?: boolean }
  | { type: 'update-settings'; settings: Partial<RoomSettings> }
  | { type: 'add-bot' }
  | { type: 'remove-player'; playerId: string }
  | { type: 'start-game' }
  | { type: 'submit-entry'; text: string }
  | { type: 'cast-vote'; entryId: string; laughEntryId?: string }
  | { type: 'send-reaction'; emoji: ReactionEmoji }
  | { type: 'advance-phase' } // Host can skip waiting or move to next reveal/round
  | { type: 'play-again'; keepScores?: boolean }
  | { type: 'ping' };

// Server -> Client WebSocket messages
export type ServerMessage =
  | { type: 'welcome'; playerId: string; playerToken: string; snapshot: RoomSnapshot }
  | { type: 'state'; snapshot: RoomSnapshot }
  | { type: 'reaction'; id: string; emoji: ReactionEmoji; playerId: string; playerName: string }
  | { type: 'toast'; text: string; tone?: 'info' | 'success' | 'warn' }
  | { type: 'error'; message: string }
  | { type: 'pong'; serverNow: number };
