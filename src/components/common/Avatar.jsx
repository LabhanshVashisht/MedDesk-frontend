import { forwardRef } from 'react';
import './Avatar.css';

const Avatar = forwardRef(({ name = '', src = '', size = 'md', role }, ref) => {
  const initials = name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  const roleColors = {
    admin: 'linear-gradient(135deg, #f59e0b, #d97706)',
    it:    'linear-gradient(135deg, #22c55e, #16a34a)',
    staff: 'linear-gradient(135deg, #06b6d4, #0e7490)',
  };

  const gradient = roleColors[role] || 'linear-gradient(135deg, #22c55e, #16a34a)';

  return (
    <div
      ref={ref}
      className={`avatar avatar-${size}`}
      style={{ background: src ? 'transparent' : gradient }}
      title={name}
    >
      {src ? (
        <img src={src} alt={name} onError={(e) => { e.target.style.display = 'none'; }} />
      ) : (
        <span className="avatar-initials">{initials || '?'}</span>
      )}
    </div>
  );
});

Avatar.displayName = 'Avatar';
export default Avatar;
