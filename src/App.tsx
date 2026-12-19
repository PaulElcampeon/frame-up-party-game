import { Volume2, VolumeX, Wifi, WifiOff } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { AVATARS } from '../shared/avatars';
import type { GameMode } from '../shared/types';
import { soundEngine } from './audio/soundEngine';
import { GameStage } from './components/GameStage';
import { LandingView } from './components/LandingView';
import { LobbyView } from './components/LobbyView';
import { ReactionOverlay } from './components/ReactionOverlay';
import { usePartySocket } from './hooks/usePartySocket';

function readInitialRoom(): string {
  const params = new URLSearchParams(window.location.search);
  const raw = params.get('room') || '';
  return raw.trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
}

function getDefaultName(): string {
  const saved = window.localStorage.getItem('frameup_name');
  if (saved) return saved;
  const funDefaults = ['Ace', 'Sunny', 'Nova', 'Ziggy', 'Milo', 'Pixel', 'Boba'];
  return funDefaults[Math.floor(Math.random() * funDefaults.length)];
}

export function App() {
  const [initialInviteCode] = useState<string>(() => readInitialRoom());
  const [activeRoomCode, setActiveRoomCode] = useState<string | null>(null);
  const [playerName, setPlayerName] = useState<string>(() => getDefaultName());
  const [avatarId, setAvatarId] = useState<string>(
    () => window.localStorage.getItem('frameup_avatar') || AVATARS[0].id
  );
  const [isHostScreen, setIsHostScreen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [muted, setMuted] = useState(false);

  const handleChangeName = useCallback((next: string) => {
    setPlayerName(next);
    window.localStorage.setItem('frameup_name', next);
  }, []);

  const handleChangeAvatar = useCallback((next: string) => {
    setAvatarId(next);
    window.localStorage.setItem('frameup_avatar', next);
  }, []);

  const { snapshot, status, reactions, toasts, clockOffsetMs, send, pushToast } = usePartySocket({
    roomCode: activeRoomCode,
    playerName: playerName.trim() || 'Player',
    avatarId,
    isHostScreen,
  });

  // Sync URL ?room= parameter
  useEffect(() => {
    const url = new URL(window.location.href);
    if (activeRoomCode) {
      url.searchParams.set('room', activeRoomCode);
    } else {
      url.searchParams.delete('room');
    }
    window.history.replaceState({}, '', url.toString());
  }, [activeRoomCode]);

  const handleCreateRoom = useCallback(
    async (opts: { mode: GameMode; quickSolo?: boolean; hostScreen?: boolean }) => {
      setBusy(true);
      try {
        const res = await fetch('/api/rooms', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            mode: opts.mode,
            quickSolo: Boolean(opts.quickSolo),
          }),
        });
        if (!res.ok) throw new Error('Could not open party studio');
        const data = (await res.json()) as { roomCode: string };
        setIsHostScreen(Boolean(opts.hostScreen));
        setActiveRoomCode(data.roomCode);
      } catch {
        pushToast('Unable to create room — please try again!', 'warn');
      } finally {
        setBusy(false);
      }
    },
    [pushToast]
  );

  const handleJoinRoom = useCallback((code: string) => {
    setIsHostScreen(false);
    setActiveRoomCode(code.toUpperCase());
  }, []);

  const handleLeave = useCallback(() => {
    soundEngine.playClick();
    setActiveRoomCode(null);
    setIsHostScreen(false);
  }, []);

  const toggleMute = () => {
    const nextMuted = soundEngine.toggleMuteAll();
    setMuted(nextMuted);
    if (!nextMuted) soundEngine.playPop();
  };

  return (
    <div className="app-root">
      {/* Ambient Animated Studio Spotlights */}
      <div className="studio-backdrop" aria-hidden="true">
        <div className="spot spot-pink" />
        <div className="spot spot-cyan" />
        <div className="spot spot-gold" />
        <div className="studio-grid-lines" />
      </div>

      {/* Persistent Compact Top Nav */}
      <nav className="topbar">
        <button
          type="button"
          className="brand-btn"
          onClick={() => {
            if (activeRoomCode) handleLeave();
          }}
        >
          <span className="brand-icon">🎬</span>
          <span className="brand-word">FRAME UP!</span>
        </button>

        <div className="topbar-right">
          {activeRoomCode && (
            <div className="topbar-room-pill">
              <span className="topbar-room-label">ROOM</span>
              <span className="topbar-room-code">{activeRoomCode}</span>
              {status === 'connected' ? (
                <Wifi size={14} className="net-ok" />
              ) : (
                <WifiOff size={14} className="net-warn" />
              )}
            </div>
          )}

          <button
            type="button"
            className="icon-btn"
            onClick={toggleMute}
            aria-label={muted ? 'Unmute audio' : 'Mute audio'}
            title={muted ? 'Unmute sounds & announcer' : 'Mute sounds & announcer'}
          >
            {muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
          </button>
        </div>
      </nav>

      {/* Main Content */}
      <main className="app-main">
        {!activeRoomCode ? (
          <LandingView
            initialRoomCode={initialInviteCode}
            playerName={playerName}
            avatarId={avatarId}
            onChangeName={handleChangeName}
            onChangeAvatar={handleChangeAvatar}
            onCreateRoom={handleCreateRoom}
            onJoinRoom={handleJoinRoom}
            busy={busy}
          />
        ) : !snapshot ? (
          <div className="connecting-card studio-panel">
            <div className="brush-spinner" />
            <h2>ENTERING STUDIO {activeRoomCode}...</h2>
            <p>Warming up the spotlights &amp; syncing live multiplayer room!</p>
            <button type="button" className="btn btn-ghost" onClick={handleLeave}>
              Cancel
            </button>
          </div>
        ) : snapshot.phase === 'lobby' ? (
          <LobbyView snapshot={snapshot} send={send} onLeave={handleLeave} />
        ) : (
          <GameStage
            snapshot={snapshot}
            clockOffsetMs={clockOffsetMs}
            send={send}
            onLeave={handleLeave}
          />
        )}
      </main>

      {/* Floating Toasts */}
      <div className="toast-stack" role="status" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`toast-pill toast-${t.tone}`}>
            {t.text}
          </div>
        ))}
      </div>

      {/* Live Flying Emoji Reactions */}
      <ReactionOverlay reactions={reactions} />
    </div>
  );
}
