import { REACTION_EMOJIS, type ReactionEmoji } from '../../shared/types';
import { soundEngine } from '../audio/soundEngine';
import type { FloatingReaction } from '../hooks/usePartySocket';

export function ReactionOverlay({ reactions }: { reactions: FloatingReaction[] }) {
  return (
    <div className="reaction-layer" aria-hidden="true">
      {reactions.map((r) => (
        <div
          key={r.id}
          className="reaction-float"
          style={{ left: `${r.xPercent}%` }}
        >
          <span className="reaction-emoji">{r.emoji}</span>
          <span className="reaction-sender">{r.playerName}</span>
        </div>
      ))}
    </div>
  );
}

export function ReactionBar({ onReact }: { onReact: (emoji: ReactionEmoji) => void }) {
  return (
    <div className="reaction-bar" role="group" aria-label="Live crowd reactions">
      {REACTION_EMOJIS.map((emoji) => (
        <button
          key={emoji}
          type="button"
          className="reaction-btn"
          onClick={() => {
            soundEngine.unlock();
            onReact(emoji);
          }}
          aria-label={`Send ${emoji} reaction`}
        >
          {emoji}
        </button>
      ))}
    </div>
  );
}
