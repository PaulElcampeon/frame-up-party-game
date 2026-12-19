import { useState } from 'react';
import { AVATAR_BY_ID, AVATARS } from '../../shared/avatars';

interface AvatarBadgeProps {
  avatarId: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  crown?: boolean;
  crownLabel?: string;
  checked?: boolean;
  ring?: boolean;
}

const SIZE_MAP = {
  xs: 28,
  sm: 38,
  md: 48,
  lg: 64,
  xl: 86,
};

export function AvatarBadge({
  avatarId,
  size = 'md',
  crown = false,
  crownLabel = 'Leader',
  checked = false,
  ring = true,
}: AvatarBadgeProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const avatar = AVATAR_BY_ID[avatarId] || AVATARS[0];
  const px = SIZE_MAP[size];

  return (
    <div
      className={`avatar-badge ${ring ? 'has-ring' : ''}`}
      style={{
        width: px,
        height: px,
      }}
      title={avatar.name}
    >
      {!imgFailed ? (
        <img
          src={`/api/art/avatar/${avatar.id}?v=2`}
          alt={avatar.name}
          loading="eager"
          onError={() => setImgFailed(true)}
          className="avatar-img"
        />
      ) : (
        <span className="avatar-emoji" style={{ fontSize: Math.round(px * 0.52) }}>
          {avatar.emoji}
        </span>
      )}
      {crown && <span className="avatar-crown" aria-label={crownLabel}>👑</span>}
      {checked && <span className="avatar-check" aria-label="Ready">✓</span>}
    </div>
  );
}
