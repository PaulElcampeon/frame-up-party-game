import { ArrowRight, Clapperboard, Cpu, Film, Ticket, Tv, Users } from 'lucide-react';
import { useState } from 'react';
import { AVATARS } from '../../shared/avatars';
import { MODE_CATALOG } from '../../shared/catalog';
import type { GameMode } from '../../shared/types';
import { soundEngine } from '../audio/soundEngine';
import { AvatarBadge } from './AvatarBadge';

interface LandingViewProps {
  initialRoomCode: string;
  playerName: string;
  avatarId: string;
  onChangeName: (name: string) => void;
  onChangeAvatar: (id: string) => void;
  onCreateRoom: (opts: { mode: GameMode; quickSolo?: boolean; hostScreen?: boolean }) => Promise<void>;
  onJoinRoom: (code: string) => void;
  busy: boolean;
}

const SHOWCASE_CARDS = [
  { id: 'bs-raccoon-mortgage', label: 'BLUFF SHOT', caption: 'Raccoon Mortgage Heist' },
  { id: 'cc-goose-boss', label: 'CAPTION CHAOS', caption: 'The Baguette Overlord' },
  { id: 'bs-knight-drivethru', label: 'BLUFF SHOT', caption: 'Drive-Thru Knight' },
];

export function LandingView({
  initialRoomCode,
  playerName,
  avatarId,
  onChangeName,
  onChangeAvatar,
  onCreateRoom,
  onJoinRoom,
  busy,
}: LandingViewProps) {
  const [tab, setTab] = useState<'host' | 'join'>(initialRoomCode ? 'join' : 'host');
  const [joinCode, setJoinCode] = useState(initialRoomCode);
  const [selectedMode, setSelectedMode] = useState<GameMode>('party-mix');

  const handleJoinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = joinCode.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (cleaned.length < 3) return;
    soundEngine.unlock();
    soundEngine.playSubmit();
    onJoinRoom(cleaned);
  };

  return (
    <div className="landing-shell">
      {/* Cinema Marquee Hero */}
      <header className="hero-header">
        <div className="marquee-badge">
          <Film size={13} />
          <span>NOW SHOWING • FREE BROWSER &amp; PHONE PARTY GAME</span>
        </div>
        <h1 className="hero-title">
          <span className="title-frame">FRAME</span>{' '}
          <span className="title-up">UP!</span>
        </h1>
        <p className="hero-subtitle">
          Movie-night bluffing, <strong>live custom art duels</strong>, and ruthless caption battles — grab your phones, zero downloads.
        </p>
      </header>

      {/* Balanced Two-Column Premiere Deck (Fits cleanly above the fold on 1280x800!) */}
      <section className="landing-grid">
        {/* Left: Cast Card + Host / Join Switcher */}
        <div className="cinema-panel hero-console">
          <div className="tab-strip" role="tablist" aria-label="Host or join screening">
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'host'}
              className={`tab-btn ${tab === 'host' ? 'is-active' : ''}`}
              onClick={() => {
                soundEngine.playClick();
                setTab('host');
              }}
            >
              <Clapperboard size={15} />
              <span>Host a Screening</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'join'}
              className={`tab-btn ${tab === 'join' ? 'is-active' : ''}`}
              onClick={() => {
                soundEngine.playClick();
                setTab('join');
              }}
            >
              <Ticket size={15} />
              <span>{initialRoomCode ? `Join ${initialRoomCode}` : 'Join with Code'}</span>
            </button>
          </div>

          <div className="field-row">
            <label htmlFor="player-name-input" className="section-eyebrow">
              STAGE NAME &amp; CAST AVATAR
            </label>
            <input
              id="player-name-input"
              className="cinema-input"
              type="text"
              maxLength={18}
              value={playerName}
              onChange={(e) => onChangeName(e.target.value)}
              placeholder="Enter your stage name..."
              autoComplete="nickname"
            />
          </div>

          <div className="avatar-picker" role="radiogroup" aria-label="Choose cast avatar">
            {AVATARS.map((av) => {
              const active = av.id === avatarId;
              return (
                <button
                  key={av.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  className={`avatar-choice ${active ? 'is-selected' : ''}`}
                  onClick={() => {
                    soundEngine.unlock();
                    soundEngine.playPop();
                    onChangeAvatar(av.id);
                  }}
                >
                  <AvatarBadge avatarId={av.id} size="md" ring={active} />
                  <span className="avatar-choice-name">{av.name}</span>
                </button>
              );
            })}
          </div>

          {tab === 'join' ? (
            <form className="join-ticket" onSubmit={handleJoinSubmit}>
              <div className="join-ticket-label">
                {initialRoomCode
                  ? `ADMIT ONE • INVITED TO ROOM ${initialRoomCode}`
                  : 'ADMIT ONE • ENTER 4-LETTER ROOM CODE'}
              </div>
              <div className="join-row">
                <input
                  className="code-input"
                  type="text"
                  maxLength={6}
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
                  placeholder="ABCD"
                  aria-label="Room Code"
                />
                <button
                  type="submit"
                  className="btn btn-crimson"
                  disabled={busy || joinCode.trim().length < 3}
                >
                  <span>ENTER</span>
                  <ArrowRight size={17} />
                </button>
              </div>
            </form>
          ) : (
            <div className="cta-stack">
              <button
                type="button"
                className="btn btn-crimson btn-xl"
                disabled={busy}
                onClick={() => {
                  soundEngine.unlock();
                  soundEngine.playRoundIntro();
                  void onCreateRoom({ mode: selectedMode, quickSolo: false });
                }}
              >
                <Users size={19} />
                <span>{busy ? 'OPENING THEATER...' : 'CREATE PARTY ROOM'}</span>
              </button>

              <div className="cta-subrow">
                <button
                  type="button"
                  className="btn btn-velvet"
                  disabled={busy}
                  onClick={() => {
                    soundEngine.unlock();
                    soundEngine.playRoundIntro();
                    void onCreateRoom({ mode: selectedMode, quickSolo: true });
                  }}
                >
                  <Cpu size={16} />
                  <span>Quick Solo vs Computer</span>
                </button>

                <button
                  type="button"
                  className="btn btn-velvet"
                  disabled={busy}
                  onClick={() => {
                    soundEngine.unlock();
                    soundEngine.playClick();
                    void onCreateRoom({ mode: selectedMode, hostScreen: true });
                  }}
                  title="Put this laptop or TV on the big screen while friends join on phones"
                >
                  <Tv size={16} />
                  <span>TV Big Screen</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Right: Feature Presentation Mode Selector + Now Showing Reel */}
        <div className="landing-right">
          <div className="cinema-panel">
            <div className="section-eyebrow">FEATURE PRESENTATION</div>
            <div className="mode-grid">
              {MODE_CATALOG.map((m) => {
                const active = selectedMode === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    className={`mode-card ${active ? 'is-selected' : ''}`}
                    onClick={() => {
                      soundEngine.unlock();
                      soundEngine.playClick();
                      setSelectedMode(m.id);
                    }}
                  >
                    <div className="mode-card-top">
                      <span className="mode-emoji">{m.emoji}</span>
                      <span className="mode-badge">{m.badge}</span>
                    </div>
                    <div className="mode-name">{m.name}</div>
                    <div className="mode-tagline">{m.tagline}</div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="cinema-panel showcase-panel">
            <div className="section-eyebrow">NOW SHOWING • FEATURED SCENES</div>
            <div className="showcase-strip">
              {SHOWCASE_CARDS.map((card) => (
                <div key={card.id} className="showcase-item">
                  <div className="showcase-thumb-wrap">
                    <img
                      src={`/api/art/card/${card.id}?v=2`}
                      alt={card.caption}
                      loading="eager"
                      className="showcase-thumb"
                    />
                    <span className="showcase-chip">{card.label}</span>
                  </div>
                  <div className="showcase-caption">{card.caption}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Subtle Cinema Credits Footer */}
      <footer className="landing-footer">
        <div className="footer-links">
          <a href="/how-to-play">How to Play</a>
          <span>·</span>
          <a href="/modes">Game Modes</a>
          <span>·</span>
          <a href="/packs">Comedy Packs</a>
          <span>·</span>
          <a href="/faq">FAQ</a>
        </div>
        <div className="footer-note">
          2–10 Players or Solo vs Computer · Free in Any Browser · No Download
        </div>
      </footer>
    </div>
  );
}
