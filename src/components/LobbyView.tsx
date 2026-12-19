import { Bot, Check, Copy, Play, Settings2, Share2, Tv, Volume2, X } from 'lucide-react';
import { useState } from 'react';
import { MODE_CATALOG, PACK_CATALOG } from '../../shared/catalog';
import type { ClientMessage, RoomSnapshot } from '../../shared/types';
import { soundEngine } from '../audio/soundEngine';
import { AvatarBadge } from './AvatarBadge';
import { QrCodeBox } from './QrCodeBox';
import { ReactionBar } from './ReactionOverlay';

interface LobbyViewProps {
  snapshot: RoomSnapshot;
  send: (msg: ClientMessage) => void;
  onLeave: () => void;
}

export function LobbyView({ snapshot, send, onLeave }: LobbyViewProps) {
  const [copied, setCopied] = useState(false);

  const me = snapshot.players.find((p) => p.id === snapshot.myPlayerId);
  const isHost = Boolean(me?.isHost);
  const inviteUrl = `${window.location.origin}/?room=${snapshot.roomCode}`;

  const activePlayerCount = snapshot.players.filter(
    (p) => !(snapshot.settings.hostScreenMode && p.isHost)
  ).length;

  const copyInvite = async () => {
    soundEngine.playPop();
    try {
      await navigator.clipboard.writeText(inviteUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback
    }
  };

  const shareInvite = async () => {
    soundEngine.playPop();
    if (navigator.share) {
      try {
        await navigator.share({
          title: `Join Room ${snapshot.roomCode} in FRAME UP!`,
          text: `Grab your phone and join my FRAME UP! party game — Room Code: ${snapshot.roomCode}`,
          url: inviteUrl,
        });
        return;
      } catch {
        // Fallback to copy
      }
    }
    void copyInvite();
  };

  return (
    <div className="lobby-shell">
      <div className="lobby-grid">
        {/* Left: Room Code + QR + Roster */}
        <div className="studio-panel lobby-invite-panel">
          <div className="invite-header">
            <div>
              <div className="section-eyebrow">STUDIO ROOM CODE</div>
              <div className="room-code-giant" data-testid="room-code">
                {snapshot.roomCode}
              </div>
              <p className="invite-hint">Scan QR or enter code at <strong>{window.location.host}</strong></p>
            </div>
            <QrCodeBox url={inviteUrl} size={126} />
          </div>

          <div className="invite-actions">
            <button type="button" className="btn btn-cyan" onClick={() => void copyInvite()}>
              {copied ? <Check size={17} /> : <Copy size={17} />}
              <span>{copied ? 'LINK COPIED!' : 'COPY INVITE LINK'}</span>
            </button>
            <button type="button" className="btn btn-ghost" onClick={() => void shareInvite()}>
              <Share2 size={17} />
              <span>SHARE</span>
            </button>
          </div>

          {/* Player Roster */}
          <div className="roster-section">
            <div className="roster-head">
              <div className="section-eyebrow">
                CONTESTANTS ({snapshot.players.length}/10)
              </div>
              {isHost && snapshot.players.length < 10 && (
                <button
                  type="button"
                  className="btn-mini btn-mini-gold"
                  onClick={() => {
                    soundEngine.playPop();
                    send({ type: 'add-bot' });
                  }}
                >
                  <Bot size={14} />
                  <span>+ ADD AI BOT</span>
                </button>
              )}
            </div>

            <div className="roster-grid">
              {snapshot.players.map((p) => {
                const isMe = p.id === snapshot.myPlayerId;
                const isTvSpectator = snapshot.settings.hostScreenMode && p.isHost;
                return (
                  <div
                    key={p.id}
                    className={`player-chip ${isMe ? 'is-me' : ''} ${!p.connected && !p.isBot ? 'is-offline' : ''}`}
                  >
                    <AvatarBadge avatarId={p.avatarId} size="sm" crown={p.isHost} />
                    <div className="player-chip-meta">
                      <div className="player-chip-name">
                        {p.name} {isMe && <span className="tag-you">YOU</span>}
                      </div>
                      <div className="player-chip-sub">
                        {p.isBot
                          ? '🤖 AI Comedy Bot'
                          : isTvSpectator
                            ? '📺 Big Screen Host'
                            : p.isHost
                              ? '👑 Show Host'
                              : p.connected
                                ? '📱 Ready on Phone'
                                : 'Reconnecting...'}
                      </div>
                    </div>
                    {isHost && !isMe && (
                      <button
                        type="button"
                        className="kick-btn"
                        aria-label={`Remove ${p.name}`}
                        onClick={() => {
                          soundEngine.playClick();
                          send({ type: 'remove-player', playerId: p.id });
                        }}
                      >
                        <X size={14} />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="lobby-react-wrap">
            <span className="lobby-react-label">TEST THE CROWD HYPE:</span>
            <ReactionBar onReact={(emoji) => send({ type: 'send-reaction', emoji })} />
          </div>
        </div>

        {/* Right: Host Show Console */}
        <div className="studio-panel lobby-settings-panel">
          <div className="section-eyebrow">
            <Settings2 size={14} style={{ display: 'inline', verticalAlign: '-2px' }} /> SHOW CONTROL DECK
          </div>

          {/* Mode Picker */}
          <div className="setting-block">
            <div className="setting-label">GAME MODE</div>
            <div className="mode-mini-grid">
              {MODE_CATALOG.map((m) => {
                const active = snapshot.settings.mode === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    disabled={!isHost}
                    className={`mode-pill ${active ? 'is-selected' : ''}`}
                    style={{ '--mode-color': m.color } as React.CSSProperties}
                    onClick={() => {
                      soundEngine.playClick();
                      send({ type: 'update-settings', settings: { mode: m.id } });
                    }}
                  >
                    <span className="mode-pill-emoji">{m.emoji}</span>
                    <div>
                      <div className="mode-pill-name">{m.name}</div>
                      <div className="mode-pill-sub">{m.tagline}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Theme Pack Picker */}
          <div className="setting-block">
            <div className="setting-label">COMEDY PACK</div>
            <div className="pack-grid">
              {PACK_CATALOG.map((pack) => {
                const active = snapshot.settings.packId === pack.id;
                return (
                  <button
                    key={pack.id}
                    type="button"
                    disabled={!isHost}
                    className={`pack-pill ${active ? 'is-selected' : ''}`}
                    onClick={() => {
                      soundEngine.playClick();
                      send({ type: 'update-settings', settings: { packId: pack.id } });
                    }}
                  >
                    <span>{pack.emoji}</span>
                    <span>{pack.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Rounds & Toggles */}
          <div className="setting-row-inline">
            <div className="setting-block">
              <div className="setting-label">ROUNDS</div>
              <div className="seg-group">
                {[3, 5, 7].map((n) => (
                  <button
                    key={n}
                    type="button"
                    disabled={!isHost}
                    className={`seg-btn ${snapshot.settings.totalRounds === n ? 'is-selected' : ''}`}
                    onClick={() => {
                      soundEngine.playClick();
                      send({ type: 'update-settings', settings: { totalRounds: n } });
                    }}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </div>

            <div className="setting-block">
              <div className="setting-label">STUDIO OPTIONS</div>
              <div className="toggle-row">
                <button
                  type="button"
                  disabled={!isHost}
                  className={`toggle-pill ${snapshot.settings.voiceAnnouncer ? 'is-on' : ''}`}
                  onClick={() => {
                    soundEngine.playClick();
                    send({
                      type: 'update-settings',
                      settings: { voiceAnnouncer: !snapshot.settings.voiceAnnouncer },
                    });
                  }}
                >
                  <Volume2 size={15} />
                  <span>AI Host Voice</span>
                </button>
                <button
                  type="button"
                  disabled={!isHost}
                  className={`toggle-pill ${snapshot.settings.hostScreenMode ? 'is-on' : ''}`}
                  onClick={() => {
                    soundEngine.playClick();
                    send({
                      type: 'update-settings',
                      settings: { hostScreenMode: !snapshot.settings.hostScreenMode },
                    });
                  }}
                >
                  <Tv size={15} />
                  <span>TV Screen Host</span>
                </button>
              </div>
            </div>
          </div>

          {/* Launch Button */}
          <div className="lobby-launch-area">
            {isHost ? (
              <>
                <button
                  type="button"
                  className="btn btn-pink btn-xl"
                  data-testid="start-game-btn"
                  onClick={() => {
                    soundEngine.unlock();
                    soundEngine.playRoundIntro();
                    send({ type: 'start-game' });
                  }}
                >
                  <Play size={22} fill="currentColor" />
                  <span>START THE SHOW!</span>
                </button>
                <div className="launch-hint">
                  {activePlayerCount < 2
                    ? 'Tip: Solo? Starting now automatically adds an AI Comedy Bot!'
                    : `${activePlayerCount} contestants ready to clash across ${snapshot.settings.totalRounds} rounds!`}
                </div>
              </>
            ) : (
              <div className="waiting-host-box">
                <div className="pulse-dot" />
                <span>Waiting for the Show Host to press Start...</span>
              </div>
            )}

            <button type="button" className="btn-link-leave" onClick={onLeave}>
              ← Leave Studio
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
