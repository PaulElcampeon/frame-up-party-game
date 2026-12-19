import { useState } from 'react';
import { AVATAR_BY_ID, AVATARS } from '../../shared/avatars';

interface AvatarBadgeProps {
  avatarId: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  crown?: boolean;
  checked?: boolean;
  ring?: boolean;
}

const SIZE_MAP = {
  xs: 28,
  sm: 38,
  md: 52,
  lg: 68,
  xl: 92,
};

export function AvatarBadge({
  avatarId,
  size = 'md',
  crown = false,
  checked = false,
  ring = true,
}: AvatarBadgeProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const avatar = AVATAR_BY_ID[avatarId] || AVATARS[0];
  const px = SIZE_MAP[size];

  return (
    <div
      className="avatar-badge"
      style={{
        width: px,
        height: px,
        borderColor: ring ? avatar.color : 'transparent',
        boxShadow: ring ? `0 0 18px ${avatar.color}55` : 'none',
        background: `radial-gradient(circle at 30% 25%, ${avatar.accent}, ${avatar.color})`,
      }}
      title={avatar.name}
    >
      {!imgFailed ? (
        <img
          src={`/api/art/avatar/${avatar.id}`}
          alt={avatar.name}
          loading="lazy"
          onError={() => setImgFailed(true)}
          className="avatar-img"
        />
      ) : (
        <span className="avatar-emoji" style={{ fontSize: Math.round(px * 0.52) }}>
          {avatar.emoji}
        </span>
      )}
      {crown && <span className="avatar-crown" aria-label="Crown">👑</span>}
      {checked && <span className="avatar-check" aria-label="Ready">✓</span>}
    </div>
  );
}
