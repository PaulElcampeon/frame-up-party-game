import confetti from 'canvas-confetti';
import {
  Check,
  Clock,
  Crown,
  FastForward,
  Lock,
  Palette,
  RotateCcw,
  Share2,
  Sparkles,
  Trophy,
  Wand2,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { ClientMessage, Player, RoomSnapshot } from '../../shared/types';
import { soundEngine } from '../audio/soundEngine';
import { AvatarBadge } from './AvatarBadge';
import { ReactionBar } from './ReactionOverlay';

interface GameStageProps {
  snapshot: RoomSnapshot;
  clockOffsetMs: number;
  send: (msg: ClientMessage) => void;
  onLeave: () => void;
}

function useCountdown(phaseEndsAt: number | null, clockOffsetMs: number) {
  const [secondsLeft, setSecondsLeft] = useState(0);
  const lastTickRef = useRef(-1);

  useEffect(() => {
    if (!phaseEndsAt) {
      setSecondsLeft(0);
      lastTickRef.current = -1;
      return;
    }

    const update = () => {
      const now = Date.now() + clockOffsetMs;
      const rem = Math.max(0, Math.ceil((phaseEndsAt - now) / 1000));
      setSecondsLeft(rem);
      if (rem <= 5 && rem > 0 && lastTickRef.current !== rem) {
        lastTickRef.current = rem;
        soundEngine.playTick(rem <= 3);
      }
    };

    update();
    const id = window.setInterval(update, 250);
    return () => window.clearInterval(id);
  }, [phaseEndsAt, clockOffsetMs]);

  return secondsLeft;
}

function renderHeadlineWithBlank(text: string) {
  const parts = text.split('_____');
  if (parts.length < 2) return text;
  return (
    <>
      {parts[0]}
      <span className="headline-blank">?????</span>
      {parts.slice(1).join('_____')}
    </>
  );
}

export function GameStage({ snapshot, clockOffsetMs, send, onLeave }: GameStageProps) {
  const [draft, setDraft] = useState('');
  const [inspireIdx, setInspireIdx] = useState(() => Math.floor(Math.random() * 10));
  const [pendingVote, setPendingVote] = useState<string | null>(null);
  const [pendingLaugh, setPendingLaugh] = useState<string | null>(null);
  const [zoomEntry, setZoomEntry] = useState<{
    id: string;
    url: string;
    caption: string;
    canVote: boolean;
  } | null>(null);
  const [recapCopied, setRecapCopied] = useState(false);

  const secondsLeft = useCountdown(snapshot.phaseEndsAt, clockOffsetMs);
  const me = snapshot.players.find((p) => p.id === snapshot.myPlayerId);
  const isHost = Boolean(me?.isHost);
  const isTvSpectator = Boolean(snapshot.settings.hostScreenMode && isHost);
  const round = snapshot.round;

  const playerMap = useMemo(() => {
    const m = new Map<string, Player>();
    for (const p of snapshot.players) m.set(p.id, p);
    return m;
  }, [snapshot.players]);

  const activeContestants = useMemo(
    () => snapshot.players.filter((p) => !(snapshot.settings.hostScreenMode && p.isHost)),
    [snapshot.players, snapshot.settings.hostScreenMode]
  );

  const rankedPlayers = useMemo(
    () => [...activeContestants].sort((a, b) => b.score - a.score),
    [activeContestants]
  );

  // Preload scene art during round-intro so Submit displays instantly with zero flash!
  useEffect(() => {
    if (round?.sceneImageUrl) {
      const img = new Image();
      img.src = round.sceneImageUrl;
    }
  }, [round?.sceneImageUrl]);

  // Preload live Prompt Panic Flux artworks as soon as each canvas completes during ai-painting!
  const preloadedUrlsRef = useRef<Set<string>>(new Set());
  useEffect(() => {
    if (!round) return;
    for (const entry of round.entries) {
      if (entry.imageUrl && entry.imageStatus === 'ready' && !preloadedUrlsRef.current.has(entry.imageUrl)) {
        preloadedUrlsRef.current.add(entry.imageUrl);
        const img = new Image();
        img.src = entry.imageUrl;
      }
    }
  }, [round]);

  // Reset per-round local inputs when round or phase transitions
  const prevPhaseKeyRef = useRef('');
  useEffect(() => {
    const key = `${snapshot.phase}_${round?.roundNumber ?? 0}`;
    if (prevPhaseKeyRef.current === key) return;
    prevPhaseKeyRef.current = key;

    if (snapshot.phase === 'round-intro') {
      setDraft('');
      setInspireIdx(Math.floor(Math.random() * 10));
      setPendingVote(null);
      setPendingLaugh(null);
      setZoomEntry(null);
      soundEngine.playRoundIntro();
    } else if (snapshot.phase === 'vote') {
      setPendingVote(null);
      setPendingLaugh(null);
    } else if (snapshot.phase === 'reveal') {
      setZoomEntry(null);
      soundEngine.playRevealBoom();
    } else if (snapshot.phase === 'podium') {
      setZoomEntry(null);
      soundEngine.playFanfare();
      const fire = (originX: number, angle: number) =>
        confetti({
          particleCount: 65,
          spread: 64,
          angle,
          origin: { x: originX, y: 0.72 },
          colors: ['#eab963', '#f5d38e', '#c92a3e', '#fbf5e9'],
        });
      fire(0.18, 60);
      fire(0.82, 120);
      window.setTimeout(() => {
        confetti({
          particleCount: 95,
          spread: 105,
          origin: { x: 0.5, y: 0.45 },
          colors: ['#eab963', '#fbf5e9', '#c92a3e'],
        });
      }, 420);
    }
  }, [snapshot.phase, round?.roundNumber]);

  const modeBadgeLabel =
    round?.activeMode === 'bluff-shot'
      ? '🕵️ BLUFF SHOT'
      : round?.activeMode === 'prompt-panic'
        ? '🎨 PROMPT PANIC'
        : '💬 CAPTION CHAOS';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = draft.trim();
    if (cleaned.length < 2) return;
    soundEngine.playSubmit();
    send({ type: 'submit-entry', text: cleaned });
  };

  const handleInspire = () => {
    if (!round || round.suggestions.length === 0) return;
    soundEngine.playPop();
    const next = round.suggestions[inspireIdx % round.suggestions.length];
    setDraft(next);
    setInspireIdx((i) => i + 1);
  };

  const handleConfirmVote = () => {
    if (!pendingVote) return;
    soundEngine.playSubmit();
    send({
      type: 'cast-vote',
      entryId: pendingVote,
      laughEntryId: pendingLaugh || undefined,
    });
  };

  const handleToggleLaugh = (entryId: string) => {
    soundEngine.playPop();
    const next = pendingLaugh === entryId ? null : entryId;
    setPendingLaugh(next);
    if (snapshot.myVotedEntryId) {
      send({
        type: 'cast-vote',
        entryId: snapshot.myVotedEntryId,
        laughEntryId: next || undefined,
      });
    }
  };

  const copyMatchRecap = async () => {
    soundEngine.playPop();
    const winner = rankedPlayers[0];
    const lines = [
      `🎬 FRAME UP! Movie Night Recap (Room ${snapshot.roomCode})`,
      `👑 Champion: ${winner ? `${winner.name} (${winner.score.toLocaleString()} pts)` : 'Legend'}`,
      ...rankedPlayers.slice(0, 5).map((p, i) => `#${i + 1} ${p.name} — ${p.score.toLocaleString()} pts`),
      `Play free in your browser: ${window.location.origin}`,
    ];
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setRecapCopied(true);
      setTimeout(() => setRecapCopied(false), 2200);
    } catch {
      // Ignore
    }
  };

  const hasLockedVote = Boolean(snapshot.myVotedEntryId);

  return (
    <div className="stage-shell">
      {/* Compact Cinema Scene Ribbon */}
      {snapshot.phase !== 'podium' && round && (
        <div className="stage-ribbon">
          <div className="ribbon-left">
            <span className="round-pill">
              SCENE {round.roundNumber} / {snapshot.settings.totalRounds}
            </span>
            <span className="mode-tag">{modeBadgeLabel}</span>
          </div>

          <div className="ribbon-right">
            {me && !isTvSpectator && (
              <div className="score-pill" title="Your current score">
                ★ {me.score.toLocaleString()}
              </div>
            )}
            {snapshot.phaseEndsAt && (
              <div className={`timer-badge ${secondsLeft <= 5 ? 'is-urgent' : ''}`}>
                <Clock size={15} />
                <span>{secondsLeft}s</span>
              </div>
            )}
            {isHost && snapshot.phase !== 'ai-painting' && (
              <button
                type="button"
                className="btn-mini btn-mini-velvet"
                onClick={() => {
                  soundEngine.playClick();
                  send({ type: 'advance-phase' });
                }}
              >
                <span>Skip</span>
                <FastForward size={13} />
              </button>
            )}
          </div>
        </div>
      )}

      {/* ==================== PHASE 1: ROUND INTRO BUMPER ==================== */}
      {snapshot.phase === 'round-intro' && round && (
        <div className="bumper-card">
          <div className="bumper-round">SCENE {round.roundNumber} OF {snapshot.settings.totalRounds}</div>
          <h2 className="bumper-title">{modeBadgeLabel}</h2>
          <p className="bumper-sub">
            {round.activeMode === 'bluff-shot'
              ? 'Study the still frame, pitch a believable fake headline, and spot the one real story.'
              : round.activeMode === 'prompt-panic'
                ? 'Pitch your wildest visual idea — watch every player’s artwork get painted live.'
                : 'Write the funniest caption or inner thought for the still frame before the clock runs out.'}
          </p>
          <div className="bumper-bar">
            <div className="bumper-bar-fill" />
          </div>
        </div>
      )}

      {/* ==================== PHASE 2: SUBMIT ==================== */}
      {snapshot.phase === 'submit' && round && (
        <div className="play-layout">
          {/* Scene Frame / Prompt Brief */}
          <div className="cinema-panel scene-panel">
            <div className="scene-eyebrow">{round.title}</div>

            {round.sceneImageUrl ? (
              <div className="cinema-frame">
                <img
                  src={round.sceneImageUrl}
                  alt={round.title}
                  loading="eager"
                  className="scene-image"
                />
              </div>
            ) : (
              <div className="ai-brief-banner">
                <Palette size={30} className="ai-brief-icon" />
                <div>
                  <div className="ai-brief-tag">LIVE ART DIRECTION</div>
                  <div className="ai-brief-sub">Type anything wild — our studio paints your scene live in seconds.</div>
                </div>
              </div>
            )}

            <h2 className="prompt-headline">
              {round.activeMode === 'bluff-shot'
                ? renderHeadlineWithBlank(round.promptText)
                : round.promptText}
            </h2>
          </div>

          {/* Controller / Input Deck */}
          <div className="cinema-panel controller-panel">
            {isTvSpectator ? (
              <div className="locked-state">
                <div className="locked-icon">📺</div>
                <h3>BIG SCREEN MODE</h3>
                <p>Cast members are secretly typing on their phones right now.</p>
              </div>
            ) : snapshot.mySubmissionText ? (
              <div className="locked-state">
                <div className="locked-icon">🎬</div>
                <h3>TAKE LOCKED IN!</h3>
                <div className="my-locked-quote">“{snapshot.mySubmissionText}”</div>
                <p className="locked-sub">Waiting for the rest of the cast to wrap...</p>
                <ReactionBar onReact={(emoji) => send({ type: 'send-reaction', emoji })} />
              </div>
            ) : (
              <form className="submit-form" onSubmit={handleSubmit}>
                <div className="section-eyebrow">
                  {round.activeMode === 'bluff-shot'
                    ? 'PITCH A FAKE BLUFF TO FOOL THE ROOM'
                    : round.activeMode === 'prompt-panic'
                      ? 'DESCRIBE YOUR AI ART SCENE'
                      : 'WRITE YOUR FUNNIEST CAPTION'}
                </div>

                <textarea
                  className="cinema-textarea"
                  rows={3}
                  maxLength={110}
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      if (draft.trim().length >= 2) {
                        soundEngine.playSubmit();
                        send({ type: 'submit-entry', text: draft.trim() });
                      }
                    }
                  }}
                  placeholder={
                    round.activeMode === 'bluff-shot'
                      ? 'Type a sneaky fake answer for the blank...'
                      : round.activeMode === 'prompt-panic'
                        ? 'e.g. Three raccoons in a trench coat driving a banana limo...'
                        : 'Type your funniest caption...'
                  }
                  autoFocus
                />

                <div className="submit-meta-row">
                  <button
                    type="button"
                    className="btn-mini btn-mini-velvet"
                    onClick={handleInspire}
                  >
                    <Wand2 size={14} />
                    <span>Inspire Me</span>
                  </button>
                  <span className="char-count">{draft.length}/110</span>
                </div>

                <button
                  type="submit"
                  className="btn btn-crimson btn-xl"
                  disabled={draft.trim().length < 2}
                >
                  <Lock size={18} />
                  <span>LOCK IT IN</span>
                </button>
              </form>
            )}

            {/* Live Cast Submission Status */}
            <div className="progress-roster">
              <div className="progress-label">
                LOCKED IN: {round.submittedPlayerIds.length} / {activeContestants.length}
              </div>
              <div className="progress-avatars">
                {activeContestants.map((p) => {
                  const done = round.submittedPlayerIds.includes(p.id);
                  return (
                    <div key={p.id} className={`mini-status ${done ? 'is-done' : ''}`}>
                      <AvatarBadge avatarId={p.avatarId} size="xs" checked={done} ring={false} />
                      <span>{p.name}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================== PHASE 3: LIVE AI PAINTING (PROMPT PANIC) ==================== */}
      {snapshot.phase === 'ai-painting' && round && (
        <div className="cinema-panel painting-stage">
          <div className="painting-header">
            <Sparkles size={26} className="spin-slow" />
            <h2>DEVELOPING FILM IN THE DARKROOM...</h2>
            <p>Painting every contestant’s custom scene live right now.</p>
          </div>
          <div className="painting-grid">
            {round.entries.map((entry, idx) => {
              const ready = entry.imageStatus === 'ready' || entry.imageStatus === 'fallback';
              return (
                <div key={entry.id} className={`painting-slot ${ready ? 'is-ready' : ''}`}>
                  <div className="painting-easel">
                    {ready ? (
                      <div className="painting-done-badge">
                        <Check size={24} />
                        <span>FRAME #{idx + 1} READY</span>
                      </div>
                    ) : (
                      <div className="painting-loader">
                        <div className="brush-spinner" />
                        <span>Painting Frame #{idx + 1}...</span>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
          <ReactionBar onReact={(emoji) => send({ type: 'send-reaction', emoji })} />
        </div>
      )}

      {/* ==================== PHASE 4: VOTE (Two-Step Select + Confirm + 😂 Comedy Gold) ==================== */}
      {snapshot.phase === 'vote' && round && (
        <div className="vote-shell">
          <div className="vote-banner cinema-panel">
            {round.sceneImageUrl && (
              <img src={round.sceneImageUrl} alt={round.title} className="vote-mini-scene" />
            )}
            <div className="vote-banner-copy">
              <div className="section-eyebrow">
                {round.activeMode === 'bluff-shot'
                  ? 'SPOT THE ONE REAL STORY'
                  : round.activeMode === 'prompt-panic'
                    ? 'GALLERY PREMIERE • VOTE FOR THE BEST FRAME'
                    : 'CRITICS CHOICE • VOTE FOR THE FUNNIEST CAPTION'}
              </div>
              <h2 className="vote-headline">
                {round.activeMode === 'bluff-shot'
                  ? renderHeadlineWithBlank(round.promptText)
                  : round.promptText}
              </h2>
              <div className="vote-sub-hint">
                {hasLockedVote
                  ? 'Vote locked! Waiting for the rest of the theater...'
                  : '1. Tap a card to select your vote  ·  2. Optionally tap 😂 for bonus Comedy Gold  ·  3. Lock in below!'}
              </div>
            </div>
          </div>

          <div className={round.activeMode === 'prompt-panic' ? 'gallery-vote-grid' : 'choice-vote-grid'}>
            {round.entries.map((entry, idx) => {
              const isMine = entry.authorId === snapshot.myPlayerId;
              const activeVoteId = snapshot.myVotedEntryId || pendingVote;
              const activeLaughId = snapshot.myLaughEntryId || pendingLaugh;
              const isSelected = activeVoteId === entry.id;
              const isLaugh = activeLaughId === entry.id;
              const canPick = !isMine && !isTvSpectator && !hasLockedVote;

              return (
                <div
                  key={entry.id}
                  className={`vote-card ${isSelected ? 'is-voted' : ''} ${isMine ? 'is-mine' : ''}`}
                >
                  {round.activeMode === 'prompt-panic' && entry.imageUrl && (
                    <button
                      type="button"
                      className="gallery-art-wrap"
                      onClick={() =>
                        setZoomEntry({
                          id: entry.id,
                          url: entry.imageUrl!,
                          caption: entry.text,
                          canVote: canPick,
                        })
                      }
                      title="Tap to inspect full artwork"
                    >
                      <img
                        src={entry.imageUrl}
                        alt={entry.text}
                        loading="eager"
                        className="gallery-art-img"
                      />
                      <span className="gallery-num">#{idx + 1}</span>
                    </button>
                  )}

                  <div className="vote-card-body">
                    <div className="vote-card-text">“{entry.text}”</div>

                    <div className="vote-card-actions">
                      {isTvSpectator ? (
                        <span className="mine-badge">VOTE ON PHONES</span>
                      ) : isMine ? (
                        <span className="mine-badge">YOUR ENTRY</span>
                      ) : (
                        <>
                          <button
                            type="button"
                            disabled={hasLockedVote}
                            className={`btn-vote ${isSelected ? 'is-active' : ''}`}
                            onClick={() => {
                              soundEngine.playPop();
                              setPendingVote(entry.id);
                            }}
                          >
                            {isSelected
                              ? hasLockedVote
                                ? '✓ VOTED'
                                : '✓ SELECTED'
                              : round.activeMode === 'bluff-shot'
                                ? 'SELECT AS REAL'
                                : 'SELECT WINNER'}
                          </button>
                          <button
                            type="button"
                            className={`btn-laugh ${isLaugh ? 'is-active' : ''}`}
                            onClick={() => handleToggleLaugh(entry.id)}
                            title="Award 😂 Comedy Gold (+250 pts)"
                          >
                            😂
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Sticky Confirm Vote Dock */}
          {!isTvSpectator && (
            <div className="vote-confirm-dock cinema-panel">
              <div className="progress-label" style={{ margin: 0 }}>
                BALLOTS CAST: {round.votedPlayerIds.length} / {activeContestants.length}
              </div>

              {hasLockedVote ? (
                <div className="vote-locked-pill">
                  <Check size={16} />
                  <span>Ballot Locked In!</span>
                </div>
              ) : (
                <button
                  type="button"
                  className="btn btn-crimson"
                  disabled={!pendingVote}
                  onClick={handleConfirmVote}
                >
                  <Lock size={16} />
                  <span>{pendingVote ? 'LOCK IN VOTE' : 'TAP A CARD TO SELECT'}</span>
                </button>
              )}
            </div>
          )}

          <div className="reaction-footer-center">
            <ReactionBar onReact={(emoji) => send({ type: 'send-reaction', emoji })} />
          </div>
        </div>
      )}

      {/* ==================== PHASE 5: DRAMATIC REVEAL ==================== */}
      {snapshot.phase === 'reveal' && round && (
        <div className="reveal-shell">
          <div className="host-quip-banner">
            {round.sceneImageUrl && (
              <img src={round.sceneImageUrl} alt={round.title} className="reveal-thumb" />
            )}
            <div className="quip-copy">
              <div className="quip-label">DIRECTOR’S VERDICT</div>
              <div className="quip-text">“{round.hostQuip}”</div>
            </div>
          </div>

          <div className={round.activeMode === 'prompt-panic' ? 'gallery-reveal-grid' : 'reveal-grid'}>
            {round.entries.map((entry) => {
              const author = playerMap.get(entry.authorId);
              const isTruth = Boolean(entry.isTruth);
              const isWinner =
                round.activeMode !== 'bluff-shot' &&
                round.roundWinnerId &&
                entry.authorId === round.roundWinnerId;

              return (
                <div
                  key={entry.id}
                  className={`reveal-card ${isTruth ? 'is-truth' : ''} ${isWinner ? 'is-winner' : ''}`}
                >
                  {round.activeMode === 'prompt-panic' && entry.imageUrl && (
                    <div className="gallery-art-wrap is-static">
                      <img src={entry.imageUrl} alt={entry.text} className="gallery-art-img" />
                    </div>
                  )}

                  <div className="reveal-top">
                    {isTruth ? (
                      <div className="truth-pill">✓ THE REAL STORY</div>
                    ) : entry.authorId === 'HOUSE' ? (
                      <div className="house-pill">STUDIO DECOY</div>
                    ) : author ? (
                      <div className="reveal-author">
                        <AvatarBadge avatarId={author.avatarId} size="xs" ring={false} />
                        <span className="reveal-author-name">{author.name}</span>
                        {isWinner && <span className="crown-tag">👑 WINNER</span>}
                      </div>
                    ) : null}

                    {(entry.pointsAwarded ?? 0) > 0 && (
                      <span className="pts-pop">+{entry.pointsAwarded?.toLocaleString()} PTS</span>
                    )}
                  </div>

                  <div className="reveal-quote">“{entry.text}”</div>

                  <div className="reveal-voters">
                    {entry.voterIds.length > 0 ? (
                      <div className="voter-chips">
                        <span className="voter-label">
                          {isTruth
                            ? 'Spotted it:'
                            : round.activeMode === 'bluff-shot'
                              ? 'Fooled:'
                              : 'Votes:'}
                        </span>
                        {entry.voterIds.map((vid) => {
                          const v = playerMap.get(vid);
                          if (!v) return null;
                          return (
                            <span key={vid} className="voter-pill">
                              <AvatarBadge avatarId={v.avatarId} size="xs" ring={false} />
                              <span>{v.name}</span>
                            </span>
                          );
                        })}
                      </div>
                    ) : (
                      <span className="voter-empty">No votes on this take</span>
                    )}

                    {entry.laughVoterIds.length > 0 && (
                      <span className="laugh-pill">
                        😂 ×{entry.laughVoterIds.length} Comedy Gold
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="stage-bottom-bar">
            <ReactionBar onReact={(emoji) => send({ type: 'send-reaction', emoji })} />
            {isHost && (
              <button
                type="button"
                className="btn btn-crimson"
                onClick={() => {
                  soundEngine.playClick();
                  send({ type: 'advance-phase' });
                }}
              >
                <span>Scoreboard</span>
                <FastForward size={16} />
              </button>
            )}
          </div>
        </div>
      )}

      {/* ==================== PHASE 6: SCOREBOARD ==================== */}
      {snapshot.phase === 'scoreboard' && round && (
        <div className="cinema-panel scoreboard-panel">
          <div className="section-eyebrow">AFTER SCENE {round.roundNumber}</div>
          <h2 className="scoreboard-title">BOX OFFICE STANDINGS</h2>

          <div className="leaderboard-list">
            {rankedPlayers.map((p, idx) => {
              const topScore = Math.max(1000, rankedPlayers[0]?.score || 1000);
              const pct = Math.max(10, Math.round((p.score / topScore) * 100));
              const delta = round.roundDeltas[p.id];

              return (
                <div key={p.id} className={`lb-row ${idx === 0 ? 'is-leader' : ''}`}>
                  <div className="lb-rank">#{idx + 1}</div>
                  <AvatarBadge avatarId={p.avatarId} size="sm" crown={idx === 0} />
                  <div className="lb-info">
                    <div className="lb-name-line">
                      <span className="lb-name">{p.name}</span>
                      {p.streak >= 2 && <span className="streak-pill">🔥 {p.streak}x</span>}
                      {delta && delta.total > 0 && (
                        <span className="delta-pill">+{delta.total.toLocaleString()}</span>
                      )}
                    </div>
                    <div className="lb-bar-track">
                      <div className="lb-bar-fill" style={{ width: `${pct}%` }} />
                    </div>
                    {delta && delta.reasons.length > 0 && (
                      <div className="lb-reasons-row">
                        {delta.reasons.map((r, i) => (
                          <span key={i} className="lb-reason-chip">{r}</span>
                        ))}
                      </div>
                    )}
                  </div>
                  <div className="lb-score">{p.score.toLocaleString()}</div>
                </div>
              );
            })}
          </div>

          {isHost && (
            <div style={{ marginTop: 18, display: 'flex', justifyContent: 'flex-end' }}>
              <button
                type="button"
                className="btn btn-crimson"
                onClick={() => {
                  soundEngine.playClick();
                  send({ type: 'advance-phase' });
                }}
              >
                <span>
                  {round.roundNumber < snapshot.settings.totalRounds ? 'Next Scene' : 'Awards Ceremony'}
                </span>
                <FastForward size={16} />
              </button>
            </div>
          )}
        </div>
      )}

      {/* ==================== PHASE 7: PODIUM FINALE ==================== */}
      {snapshot.phase === 'podium' && (
        <div className="podium-shell">
          <div className="cinema-panel podium-panel">
            <div className="podium-eyebrow">THAT’S A WRAP!</div>
            <h2 className="podium-title">THE GOLDEN FRAME AWARDS</h2>

            <div className="podium-stage">
              {/* 2nd Place */}
              {rankedPlayers[1] && (
                <div className="podium-col podium-2">
                  <AvatarBadge avatarId={rankedPlayers[1].avatarId} size="lg" />
                  <div className="podium-name">{rankedPlayers[1].name}</div>
                  <div className="podium-pts">{rankedPlayers[1].score.toLocaleString()} pts</div>
                  <div className="podium-block block-silver">2</div>
                </div>
              )}

              {/* 1st Place — single floating crown above avatar (no double crown!) */}
              {rankedPlayers[0] && (
                <div className="podium-col podium-1">
                  <Crown size={32} className="champ-crown-icon" />
                  <AvatarBadge avatarId={rankedPlayers[0].avatarId} size="xl" crown={false} />
                  <div className="podium-name is-champ">{rankedPlayers[0].name}</div>
                  <div className="podium-pts is-champ">
                    {rankedPlayers[0].score.toLocaleString()} pts
                  </div>
                  <div className="podium-block block-gold">1</div>
                </div>
              )}

              {/* 3rd Place */}
              {rankedPlayers[2] && (
                <div className="podium-col podium-3">
                  <AvatarBadge avatarId={rankedPlayers[2].avatarId} size="md" />
                  <div className="podium-name">{rankedPlayers[2].name}</div>
                  <div className="podium-pts">{rankedPlayers[2].score.toLocaleString()} pts</div>
                  <div className="podium-block block-bronze">3</div>
                </div>
              )}
            </div>

            {/* Superlative Awards */}
            {snapshot.awards.length > 0 && (
              <div className="awards-section">
                <div className="section-eyebrow">
                  <Trophy size={13} style={{ display: 'inline', verticalAlign: '-2px', marginRight: 6 }} />
                  ACADEMY SUPERLATIVES
                </div>
                <div className="awards-grid">
                  {snapshot.awards.map((aw) => (
                    <div key={aw.id} className="award-card">
                      <div className="award-emoji">{aw.emoji}</div>
                      <div>
                        <div className="award-title">{aw.title}</div>
                        <div className="award-winner">{aw.playerName}</div>
                        <div className="award-desc">{aw.description}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="podium-actions">
              {isHost && (
                <button
                  type="button"
                  className="btn btn-crimson btn-xl"
                  onClick={() => {
                    soundEngine.playRoundIntro();
                    send({ type: 'play-again', keepScores: false });
                  }}
                >
                  <RotateCcw size={18} />
                  <span>PLAY AGAIN</span>
                </button>
              )}

              <button type="button" className="btn btn-velvet" onClick={() => void copyMatchRecap()}>
                <Share2 size={16} />
                <span>{recapCopied ? 'Recap Copied' : 'Copy Recap'}</span>
              </button>

              <button type="button" className="btn btn-velvet" onClick={onLeave}>
                Home
              </button>
            </div>

            <div className="reaction-footer-center" style={{ marginTop: 14 }}>
              <ReactionBar onReact={(emoji) => send({ type: 'send-reaction', emoji })} />
            </div>
          </div>
        </div>
      )}

      {/* Fullscreen Lightbox for Prompt Panic AI Artworks */}
      {zoomEntry && (
        <div className="lightbox-backdrop" onClick={() => setZoomEntry(null)}>
          <div className="lightbox-card" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              className="lightbox-close"
              onClick={() => setZoomEntry(null)}
              aria-label="Close zoom"
            >
              <X size={20} />
            </button>
            <img src={zoomEntry.url} alt={zoomEntry.caption} className="lightbox-img" />
            <div className="lightbox-footer">
              <div className="lightbox-caption">“{zoomEntry.caption}”</div>
              {zoomEntry.canVote && (
                <button
                  type="button"
                  className="btn btn-crimson"
                  onClick={() => {
                    soundEngine.playPop();
                    setPendingVote(zoomEntry.id);
                    setZoomEntry(null);
                  }}
                >
                  <Check size={16} />
                  <span>Select This Frame</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
