import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  ClientMessage,
  ReactionEmoji,
  RoomSnapshot,
  ServerMessage,
} from '../../shared/types';
import { soundEngine } from '../audio/soundEngine';

export interface FloatingReaction {
  id: string;
  emoji: ReactionEmoji;
  playerName: string;
  xPercent: number;
  createdAt: number;
}

export interface ToastItem {
  id: string;
  text: string;
  tone: 'info' | 'success' | 'warn';
}

export function usePartySocket(opts: {
  roomCode: string | null;
  playerName: string;
  avatarId: string;
  isHostScreen?: boolean;
}) {
  const { roomCode, playerName, avatarId, isHostScreen } = opts;
  const [snapshot, setSnapshot] = useState<RoomSnapshot | null>(null);
  const [status, setStatus] = useState<'idle' | 'connecting' | 'connected' | 'error'>('idle');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [reactions, setReactions] = useState<FloatingReaction[]>([]);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [clockOffsetMs, setClockOffsetMs] = useState(0);

  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimer = useRef<number | null>(null);
  const pingTimer = useRef<number | null>(null);
  const mountedRef = useRef(true);

  const pushToast = useCallback((text: string, tone: 'info' | 'success' | 'warn' = 'info') => {
    const id = `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-2), { id, text, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3400);
  }, []);

  const send = useCallback((msg: ClientMessage) => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(msg));
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (!roomCode) {
      setSnapshot(null);
      setStatus('idle');
      setErrorMsg(null);
      return;
    }

    let closedIntentionally = false;
    let attempt = 0;

    const tokenStorageKey = `frameup_token_${roomCode.toUpperCase()}`;

    const connect = () => {
      if (!mountedRef.current || closedIntentionally) return;
      setStatus('connecting');
      setErrorMsg(null);

      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsUrl = `${protocol}//${window.location.host}/ws/${encodeURIComponent(roomCode.toUpperCase())}`;
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = () => {
        if (!mountedRef.current) return;
        attempt = 0;
        setStatus('connected');
        const savedToken = window.sessionStorage.getItem(tokenStorageKey) || undefined;
        const joinMsg: ClientMessage = {
          type: 'join',
          name: playerName || 'Player',
          avatarId: avatarId || 'trash-panda',
          playerToken: savedToken,
          isHostScreen: Boolean(isHostScreen),
        };
        ws.send(JSON.stringify(joinMsg));

        if (pingTimer.current) window.clearInterval(pingTimer.current);
        pingTimer.current = window.setInterval(() => {
          if (ws.readyState === WebSocket.OPEN) {
            ws.send(JSON.stringify({ type: 'ping' }));
          }
        }, 18000);
      };

      ws.onmessage = (ev) => {
        if (typeof ev.data !== 'string') return;
        let msg: ServerMessage;
        try {
          msg = JSON.parse(ev.data) as ServerMessage;
        } catch {
          return;
        }

        if (msg.type === 'welcome') {
          window.sessionStorage.setItem(tokenStorageKey, msg.playerToken);
          setClockOffsetMs(msg.snapshot.serverNow - Date.now());
          setSnapshot(msg.snapshot);
        } else if (msg.type === 'state') {
          setClockOffsetMs(msg.snapshot.serverNow - Date.now());
          setSnapshot(msg.snapshot);
          if (msg.snapshot.announcerLine?.voiceKey && msg.snapshot.settings.voiceAnnouncer) {
            soundEngine.playAnnouncerVoice(
              msg.snapshot.announcerLine.voiceKey,
              msg.snapshot.announcerLine.id
            );
          }
        } else if (msg.type === 'reaction') {
          soundEngine.playReaction();
          const item: FloatingReaction = {
            id: msg.id,
            emoji: msg.emoji,
            playerName: msg.playerName,
            xPercent: 12 + Math.random() * 76,
            createdAt: Date.now(),
          };
          setReactions((prev) => [...prev.slice(-18), item]);
          window.setTimeout(() => {
            setReactions((prev) => prev.filter((r) => r.id !== item.id));
          }, 2400);
        } else if (msg.type === 'toast') {
          pushToast(msg.text, msg.tone || 'info');
        } else if (msg.type === 'error') {
          setErrorMsg(msg.message);
          pushToast(msg.message, 'warn');
        } else if (msg.type === 'pong') {
          setClockOffsetMs(msg.serverNow - Date.now());
        }
      };

      ws.onclose = () => {
        if (pingTimer.current) {
          window.clearInterval(pingTimer.current);
          pingTimer.current = null;
        }
        if (closedIntentionally || !mountedRef.current) return;
        attempt += 1;
        const delay = Math.min(5000, 600 * attempt);
        setStatus('connecting');
        reconnectTimer.current = window.setTimeout(connect, delay);
      };

      ws.onerror = () => {
        // onclose will trigger reconnect
      };
    };

    connect();

    return () => {
      closedIntentionally = true;
      if (reconnectTimer.current) window.clearTimeout(reconnectTimer.current);
      if (pingTimer.current) window.clearInterval(pingTimer.current);
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
    };
  }, [roomCode, playerName, avatarId, isHostScreen, pushToast]);

  return {
    snapshot,
    status,
    errorMsg,
    reactions,
    toasts,
    clockOffsetMs,
    send,
    pushToast,
  };
}
