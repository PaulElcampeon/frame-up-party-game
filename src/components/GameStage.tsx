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
  const [inspireIdx, setInspireIdx] = useState(0);
  const [selectedVote, setSelectedVote] = useState<string | null>(null);
  const [selectedLaugh, setSelectedLaugh] = useState<string | null>(null);
  const [zoomImage, setZoomImage] = useState<{ url: string; caption: string } | null>(null);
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

  // Reset per-round local inputs when round or phase transitions
  const prevPhaseKeyRef = useRef('');
  useEffect(() => {
    const key = `${snapshot.phase}_${round?.roundNumber ?? 0}`;
    if (prevPhaseKeyRef.current === key) return;
    prevPhaseKeyRef.current = key;

    if (snapshot.phase === 'round-intro') {
      setDraft('');
      setInspireIdx(0);
      setSelectedVote(null);
      setSelectedLaugh(null);
      soundEngine.playRoundIntro();
    } else if (snapshot.phase === 'reveal') {
      soundEngine.playRevealBoom();
    } else if (snapshot.phase === 'podium') {
      soundEngine.playFanfare();
      // Multi-cannon confetti explosion!
      const fire = (originX: number, angle: number) =>
        confetti({
          particleCount: 70,
          spread: 68,
          angle,
          origin: { x: originX, y: 0.72 },
          colors: ['#ff2e88', '#00e5ff', '#ffc83d', '#39ff88', '#a855f7'],
        });
      fire(0.18, 60);
      fire(0.82, 120);
      window.setTimeout(() => {
        confetti({
          particleCount: 110,
          spread: 110,
          origin: { x: 0.5, y: 0.45 },
          colors: ['#ffc83d', '#ff2e88', '#00e5ff', '#ffffff'],
        });
      }, 450);
    }
  }, [snapshot.phase, round?.roundNumber]);

  const modeBadgeLabel =
    round?.activeMode === 'bluff-shot'
      ? '🕵️ BLUFF SHOT'
      : round?.activeMode === 'prompt-panic'
        ? '🎨 PROMPT PANIC • LIVE AI'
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

  const handleVote = (entryId: string) => {
    soundEngine.playSubmit();
    setSelectedVote(entryId);
    send({
      type: 'cast-vote',
      entryId,
      laughEntryId: selectedLaugh || undefined,
    });
  };

  const handleToggleLaugh = (entryId: string) => {
    soundEngine.playPop();
    const next = selectedLaugh === entryId ? null : entryId;
    setSelectedLaugh(next);
    const activeVote = selectedVote || snapshot.myVotedEntryId;
    if (activeVote) {
      send({
        type: 'cast-vote',
        entryId: activeVote,
        laughEntryId: next || undefined,
      });
    }
  };

  const copyMatchRecap = async () => {
    soundEngine.playPop();
    const winner = rankedPlayers[0];
    const lines = [
      `🏆 FRAME UP! Party Match Recap (Room ${snapshot.roomCode})`,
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

  return (
    <div className="stage-shell">
      {/* Compact Studio Top Ribbon */}
      {snapshot.phase !== 'podium' && round && (
        <div className="stage-ribbon">
          <div className="ribbon-left">
            <span className="round-pill">
              ROUND {round.roundNumber} / {snapshot.settings.totalRounds}
            </span>
            <span className={`mode-tag mode-tag-${round.activeMode}`}>{modeBadgeLabel}</span>
          </div>

          <div className="ribbon-right">
            {snapshot.phaseEndsAt && (
              <div className={`timer-badge ${secondsLeft <= 5 ? 'is-urgent' : ''}`}>
                <Clock size={16} />
                <span>{secondsLeft}s</span>
              </div>
            )}
            {isHost && snapshot.phase !== 'ai-painting' && (
              <button
                type="button"
                className="btn-mini btn-mini-ghost"
                onClick={() => {
                  soundEngine.playClick();
                  send({ type: 'advance-phase' });
                }}
              >
                <span>NEXT</span>
                <FastForward size={13} />
              </button>
            )}
          </div>
        </div>
      )}

      {/* ==================== PHASE 1: ROUND INTRO BUMPER ==================== */}
      {snapshot.phase === 'round-intro' && round && (
        <div className="bumper-card">
          <div className="bumper-round">ROUND {round.roundNumber}</div>
          <h2 className="bumper-title">{modeBadgeLabel}</h2>
          <p className="bumper-sub">
            {round.activeMode === 'bluff-shot'
              ? 'Study the wild illustration, invent a convincing fake punchline, and fool the room!'
              : round.activeMode === 'prompt-panic'
                ? 'Type your wildest visual idea — Cloudflare AI paints every player’s canvas LIVE!'
                : 'Drop the sharpest, funniest caption for the scene before the buzzer!'}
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
          <div className="studio-panel scene-panel">
            <div className="scene-eyebrow">{round.title}</div>

            {round.sceneImageUrl ? (
              <div className="golden-frame">
                <img
                  src={round.sceneImageUrl}
                  alt={round.title}
                  className="scene-image"
                />
              </div>
            ) : (
              <div className="ai-brief-banner">
                <Palette size={34} className="ai-brief-icon" />
                <div>
                  <div className="ai-brief-tag">LIVE CLOUDFLARE FLUX ART CHALLENGE</div>
                  <div className="ai-brief-sub">Whatever you type will be painted live in ~3 seconds!</div>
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
          <div className="studio-panel controller-panel">
            {isTvSpectator ? (
              <div className="locked-state">
                <div className="locked-icon">📺</div>
                <h3>TV BIG SCREEN MODE</h3>
                <p>Players are typing secretly on their phones right now!</p>
              </div>
            ) : snapshot.mySubmissionText ? (
              <div className="locked-state">
                <div className="locked-icon">🔒</div>
                <h3>LOCKED IN!</h3>
                <div className="my-locked-quote">“{snapshot.mySubmissionText}”</div>
                <p className="locked-sub">Waiting for the rest of the studio to finish...</p>
                <ReactionBar onReact={(emoji) => send({ type: 'send-reaction', emoji })} />
              </div>
            ) : (
              <form className="submit-form" onSubmit={handleSubmit}>
                <div className="section-eyebrow">
                  {round.activeMode === 'bluff-shot'
                    ? 'WRITE A FAKE BLUFF TO FOOL EVERYONE'
                    : round.activeMode === 'prompt-panic'
                      ? 'DESCRIBE YOUR HILARIOUS AI SCENE'
                      : 'WRITE YOUR FUNNIEST CAPTION'}
                </div>

                <textarea
                  className="studio-textarea"
                  rows={3}
                  maxLength={110}
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder={
                    round.activeMode === 'bluff-shot'
                      ? 'Type a sneaky fake answer for the blank...'
                      : round.activeMode === 'prompt-panic'
                        ? 'e.g. A grumpy raccoon DJing a neon laser rave...'
                        : 'Type your funniest punchline...'
                  }
                  autoFocus
                />

                <div className="submit-meta-row">
                  <button
                    type="button"
                    className="btn-mini btn-mini-cyan"
                    onClick={handleInspire}
                  >
                    <Wand2 size={14} />
                    <span>⚡ INSPIRE ME</span>
                  </button>
                  <span className="char-count">{draft.length}/110</span>
                </div>

                <button
                  type="submit"
                  className="btn btn-pink btn-xl"
                  disabled={draft.trim().length < 2}
                >
                  <Lock size={19} />
                  <span>LOCK IT IN!</span>
                </button>
              </form>
            )}

            {/* Live Player Submission Status */}
            <div className="progress-roster">
              <div className="progress-label">
                LOCKED IN: {round.submittedPlayerIds.length} / {activeContestants.length}
              </div>
              <div className="progress-avatars">
                {activeContestants.map((p) => {
                  const done = round.submittedPlayerIds.includes(p.id);
                  return (
                    <div key={p.id} className={`mini-status ${done ? 'is-done' : ''}`}>
                      <AvatarBadge avatarId={p.avatarId} size="xs" checked={done} />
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
        <div className="studio-panel painting-stage">
          <div className="painting-header">
            <Sparkles size={28} className="spin-slow" />
            <h2>CLOUDFLARE AI ART STUDIO IS PAINTING LIVE!</h2>
            <p>Generating every contestant’s custom masterpiece with Flux-1-Schnell...</p>
          </div>
          <div className="painting-grid">
            {round.entries.map((entry, idx) => {
              const ready = entry.imageStatus === 'ready' || entry.imageStatus === 'fallback';
              return (
                <div key={entry.id} className={`painting-slot ${ready ? 'is-ready' : ''}`}>
                  <div className="painting-easel">
                    {ready ? (
                      <div className="painting-done-badge">
                        <Check size={28} />
                        <span>MASTERPIECE #{idx + 1} READY!</span>
                      </div>
                    ) : (
                      <div className="painting-loader">
                        <div className="brush-spinner" />
                        <span>Painting Canvas #{idx + 1}...</span>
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

      {/* ==================== PHASE 4: VOTE ==================== */}
      {snapshot.phase === 'vote' && round && (
        <div className="vote-shell">
          <div className="vote-banner studio-panel">
            {round.sceneImageUrl && (
              <img src={round.sceneImageUrl} alt={round.title} className="vote-mini-scene" />
            )}
            <div className="vote-banner-copy">
              <div className="section-eyebrow">
                {round.activeMode === 'bluff-shot'
                  ? 'FIND THE ONE REAL STORY!'
                  : round.activeMode === 'prompt-panic'
                    ? 'VOTE FOR THE GREATEST AI MASTERPIECE!'
                    : 'VOTE FOR THE FUNNIEST CAPTION!'}
              </div>
              <h2 className="vote-headline">
                {round.activeMode === 'bluff-shot'
                  ? renderHeadlineWithBlank(round.promptText)
                  : round.promptText}
              </h2>
              <div className="vote-sub-hint">
                Tap a card to cast your vote — and tap 😂 to award bonus <strong>Comedy Gold</strong> points!
              </div>
            </div>
          </div>

          <div className={round.activeMode === 'prompt-panic' ? 'gallery-vote-grid' : 'choice-vote-grid'}>
            {round.entries.map((entry, idx) => {
              const isMine = entry.authorId === snapshot.myPlayerId;
              const isMyVote = (selectedVote || snapshot.myVotedEntryId) === entry.id;
              const isMyLaugh = (selectedLaugh || snapshot.myLaughEntryId) === entry.id;

              return (
                <div
                  key={entry.id}
                  className={`vote-card ${isMyVote ? 'is-voted' : ''} ${isMine ? 'is-mine' : ''}`}
                >
                  {round.activeMode === 'prompt-panic' && entry.imageUrl && (
                    <button
                      type="button"
                      className="gallery-art-wrap"
                      onClick={() => setZoomImage({ url: entry.imageUrl!, caption: entry.text })}
                      title="Tap to zoom artwork"
                    >
                      <img src={entry.imageUrl} alt={entry.text} className="gallery-art-img" />
                      <span className="gallery-num">#{idx + 1}</span>
                    </button>
                  )}

                  <div className="vote-card-body">
                    <div className="vote-card-text">“{entry.text}”</div>

                    <div className="vote-card-actions">
                      {isTvSpectator ? (
                        <span className="mine-badge">VOTE ON PHONES 📱</span>
                      ) : isMine ? (
                        <span className="mine-badge">YOUR ENTRY ✨</span>
                      ) : (
                        <>
                          <button
                            type="button"
                            className={`btn-vote ${isMyVote ? 'is-active' : ''}`}
                            onClick={() => handleVote(entry.id)}
                          >
                            {isMyVote ? '✓ VOTED!' : round.activeMode === 'bluff-shot' ? 'THIS IS REAL!' : 'VOTE CROWN 👑'}
                          </button>
                          <button
                            type="button"
                            className={`btn-laugh ${isMyLaugh ? 'is-active' : ''}`}
                            onClick={() => handleToggleLaugh(entry.id)}
                            title="Award 😂 Comedy Gold bonus!"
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

          <div className="vote-footer">
            <div className="progress-label">
              VOTES IN: {round.votedPlayerIds.length} / {activeContestants.length}
            </div>
            <ReactionBar onReact={(emoji) => send({ type: 'send-reaction', emoji })} />
          </div>
        </div>
      )}

      {/* ==================== PHASE 5: DRAMATIC REVEAL ==================== */}
      {snapshot.phase === 'reveal' && round && (
        <div className="reveal-shell">
          <div className="host-quip-banner">
            <span className="quip-mic">🎙️</span>
            <div>
              <div className="quip-label">STUDIO HOST VERDICT</div>
              <div className="quip-text">“{round.hostQuip}”</div>
            </div>
          </div>

          <div className={round.activeMode === 'prompt-panic' ? 'gallery-vote-grid' : 'reveal-grid'}>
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
                      <div className="truth-pill">✅ THE REAL ABSURD TRUTH!</div>
                    ) : entry.authorId === 'HOUSE' ? (
                      <div className="house-pill">🎩 STUDIO HOUSE DECOY</div>
                    ) : author ? (
                      <div className="reveal-author">
                        <AvatarBadge avatarId={author.avatarId} size="xs" crown={Boolean(isWinner)} />
                        <span>{author.name}</span>
                        {isWinner && <span className="crown-tag">👑 ROUND WINNER</span>}
                      </div>
                    ) : null}

                    {(entry.pointsAwarded ?? 0) > 0 && (
                      <span className="pts-pop">+{entry.pointsAwarded} PTS</span>
                    )}
                  </div>

                  <div className="reveal-quote">“{entry.text}”</div>

                  {/* Who voted for this entry */}
                  <div className="reveal-voters">
                    {entry.voterIds.length > 0 ? (
                      <div className="voter-chips">
                        <span className="voter-label">
                          {isTruth ? '🎯 Nailed it:' : round.activeMode === 'bluff-shot' ? '🤡 Fooled:' : '❤️ Votes:'}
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
                      <span className="voter-empty">No votes on this one!</span>
                    )}

                    {entry.laughVoterIds.length > 0 && (
                      <span className="laugh-pill">
                        😂 ×{entry.laughVoterIds.length} Comedy Gold!
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="vote-footer">
            <ReactionBar onReact={(emoji) => send({ type: 'send-reaction', emoji })} />
          </div>
        </div>
      )}

      {/* ==================== PHASE 6: SCOREBOARD ==================== */}
      {snapshot.phase === 'scoreboard' && round && (
        <div className="studio-panel scoreboard-panel">
          <div className="section-eyebrow">AFTER ROUND {round.roundNumber}</div>
          <h2 className="scoreboard-title">🏆 STUDIO LEADERBOARD</h2>

          <div className="leaderboard-list">
            {rankedPlayers.map((p, idx) => {
              const topScore = Math.max(1000, rankedPlayers[0]?.score || 1000);
              const pct = Math.max(12, Math.round((p.score / topScore) * 100));
              const delta = round.roundDeltas[p.id];

              return (
                <div key={p.id} className={`lb-row ${idx === 0 ? 'is-leader' : ''}`}>
                  <div className="lb-rank">#{idx + 1}</div>
                  <AvatarBadge avatarId={p.avatarId} size="sm" crown={idx === 0} />
                  <div className="lb-info">
                    <div className="lb-name-line">
                      <span className="lb-name">{p.name}</span>
                      {p.streak >= 2 && <span className="streak-pill">🔥 {p.streak}x STREAK</span>}
                      {delta && delta.total > 0 && (
                        <span className="delta-pill">+{delta.total.toLocaleString()}</span>
                      )}
                    </div>
                    <div className="lb-bar-track">
                      <div className="lb-bar-fill" style={{ width: `${pct}%` }} />
                    </div>
                    {delta && delta.reasons.length > 0 && (
                      <div className="lb-reasons">{delta.reasons.join(' • ')}</div>
                    )}
                  </div>
                  <div className="lb-score">{p.score.toLocaleString()}</div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ==================== PHASE 7: PODIUM FINALE ==================== */}
      {snapshot.phase === 'podium' && (
        <div className="podium-shell">
          <div className="studio-panel podium-panel">
            <div className="podium-eyebrow">🎬 THAT’S A WRAP!</div>
            <h2 className="podium-title">GOLDEN FRAME CHAMPIONS</h2>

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

              {/* 1st Place */}
              {rankedPlayers[0] && (
                <div className="podium-col podium-1">
                  <Crown size={36} className="champ-crown-icon" />
                  <AvatarBadge avatarId={rankedPlayers[0].avatarId} size="xl" crown />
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
                  <Trophy size={14} style={{ display: 'inline', verticalAlign: '-2px' }} /> SPECIAL STUDIO AWARDS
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
                  className="btn btn-pink btn-xl"
                  onClick={() => {
                    soundEngine.playRoundIntro();
                    send({ type: 'play-again', keepScores: false });
                  }}
                >
                  <RotateCcw size={20} />
                  <span>PLAY AGAIN!</span>
                </button>
              )}

              <button type="button" className="btn btn-cyan" onClick={() => void copyMatchRecap()}>
                <Share2 size={18} />
                <span>{recapCopied ? 'RECAP COPIED!' : 'COPY MATCH RECAP'}</span>
              </button>

              <button type="button" className="btn btn-ghost" onClick={onLeave}>
                HOME
              </button>
            </div>

            <div style={{ marginTop: 18 }}>
              <ReactionBar onReact={(emoji) => send({ type: 'send-reaction', emoji })} />
            </div>
          </div>
        </div>
      )}

      {/* Fullscreen Lightbox for Prompt Panic AI Artworks */}
      {zoomImage && (
        <div className="lightbox-backdrop" onClick={() => setZoomImage(null)}>
          <div className="lightbox-card" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              className="lightbox-close"
              onClick={() => setZoomImage(null)}
              aria-label="Close zoom"
            >
              <X size={20} />
            </button>
            <img src={zoomImage.url} alt={zoomImage.caption} className="lightbox-img" />
            <div className="lightbox-caption">“{zoomImage.caption}”</div>
          </div>
        </div>
      )}
    </div>
  );
}
