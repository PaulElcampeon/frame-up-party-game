import { Sparkles, Tv, Users, Zap, ArrowRight, Bot } from 'lucide-react';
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
      {/* Studio Hero Header */}
      <header className="hero-header">
        <div className="hero-pill">
          <Sparkles size={15} />
          <span>FREE BROWSER &amp; PHONE PARTY GAME • LIVE CLOUDFLARE AI</span>
        </div>
        <h1 className="hero-title">
          <span className="title-frame">FRAME</span>{' '}
          <span className="title-up">UP!</span>
        </h1>
        <p className="hero-subtitle">
          Fool your friends with ridiculous fake headlines, paint <strong>LIVE AI masterpieces</strong> on your phone in 3 seconds, and roast wild scenes — zero downloads!
        </p>
      </header>

      {/* Main Play Console */}
      <section className="landing-grid">
        {/* Left: Player Card + Actions */}
        <div className="studio-panel hero-console">
          <div className="section-eyebrow">1. PICK YOUR STUDIO PERSONA</div>

          <div className="name-row">
            <label htmlFor="player-name-input" className="sr-only">
              Your Nickname
            </label>
            <input
              id="player-name-input"
              className="studio-input"
              type="text"
              maxLength={18}
              value={playerName}
              onChange={(e) => onChangeName(e.target.value)}
              placeholder="Enter your nickname..."
              autoComplete="nickname"
            />
          </div>

          <div className="avatar-picker" role="radiogroup" aria-label="Choose mascot avatar">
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

          {/* Join Room Invite Box (highlighted first if coming from a ?room= link!) */}
          <form className={`join-box ${initialRoomCode ? 'is-invited' : ''}`} onSubmit={handleJoinSubmit}>
            <div className="join-box-label">
              {initialRoomCode ? `🎟️ INVITED TO ROOM ${initialRoomCode}!` : 'HAVE A 4-LETTER ROOM CODE?'}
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
                className="btn btn-cyan"
                disabled={busy || joinCode.trim().length < 3}
              >
                <span>JOIN</span>
                <ArrowRight size={18} />
              </button>
            </div>
          </form>

          <div className="divider-label"><span>OR START A NEW SHOW</span></div>

          <div className="cta-stack">
            <button
              type="button"
              className="btn btn-pink btn-xl"
              disabled={busy}
              onClick={() => {
                soundEngine.unlock();
                soundEngine.playRoundIntro();
                void onCreateRoom({ mode: selectedMode, quickSolo: false });
              }}
            >
              <Users size={21} />
              <span>{busy ? 'OPENING STUDIO...' : 'CREATE PARTY ROOM'}</span>
            </button>

            <div className="cta-subrow">
              <button
                type="button"
                className="btn btn-gold"
                disabled={busy}
                onClick={() => {
                  soundEngine.unlock();
                  soundEngine.playRoundIntro();
                  void onCreateRoom({ mode: selectedMode, quickSolo: true });
                }}
              >
                <Bot size={18} />
                <span>QUICK SOLO VS AI BOTS</span>
              </button>

              <button
                type="button"
                className="btn btn-ghost"
                disabled={busy}
                onClick={() => {
                  soundEngine.unlock();
                  soundEngine.playClick();
                  void onCreateRoom({ mode: selectedMode, hostScreen: true });
                }}
                title="Put this laptop or TV on the big screen while friends join on phones"
              >
                <Tv size={18} />
                <span>TV BIG SCREEN</span>
              </button>
            </div>
          </div>
        </div>

        {/* Right: Mode Selector + Visual Scene Showcase */}
        <div className="landing-right">
          <div className="studio-panel">
            <div className="section-eyebrow">2. CHOOSE YOUR CHAOS MODE</div>
            <div className="mode-grid">
              {MODE_CATALOG.map((m) => {
                const active = selectedMode === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    className={`mode-card ${active ? 'is-selected' : ''}`}
                    style={{ '--mode-color': m.color } as React.CSSProperties}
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

          <div className="studio-panel showcase-panel">
            <div className="section-eyebrow">
              <Zap size={14} style={{ display: 'inline', verticalAlign: '-2px' }} /> LIVE AI-ILLUSTRATED SCENES
            </div>
            <div className="showcase-strip">
              {SHOWCASE_CARDS.map((card) => (
                <div key={card.id} className="showcase-item">
                  <div className="showcase-thumb-wrap">
                    <img
                      src={`/api/art/card/${card.id}`}
                      alt={card.caption}
                      loading="lazy"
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

      {/* Clean SEO Footer Links */}
      <footer className="landing-footer">
        <div className="footer-links">
          <a href="/how-to-play">How to Play</a>
          <span>•</span>
          <a href="/modes">Game Modes</a>
          <span>•</span>
          <a href="/packs">Comedy Packs</a>
        </div>
        <div className="footer-note">
          2–10 Players (or Solo vs AI Bots) • Powered by Cloudflare Durable Objects &amp; Workers AI
        </div>
      </footer>
    </div>
  );
}
