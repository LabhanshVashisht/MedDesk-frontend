import { useNavigate } from 'react-router-dom';
import { Home, AlertTriangle } from 'lucide-react';

export default function NotFoundPage() {
  const navigate = useNavigate();
  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      gap: '1.25rem',
      textAlign: 'center',
      padding: '2rem',
      background: 'var(--bg-base)',
      backgroundImage: 'radial-gradient(ellipse 60% 50% at 50% 0%, rgba(34,197,94,0.1) 0%, transparent 60%)',
    }}>
      {/* Decorative glow */}
      <div style={{
        position: 'absolute',
        width: '400px', height: '400px',
        borderRadius: '50%',
        background: 'radial-gradient(circle, rgba(34,197,94,0.06) 0%, transparent 70%)',
        pointerEvents: 'none',
      }} />
      <AlertTriangle size={52} style={{ color: '#f59e0b', opacity: 0.8, filter: 'drop-shadow(0 0 12px rgba(245,158,11,0.4))' }} />
      <h1 style={{
        fontSize: '6rem', fontWeight: 900,
        background: 'linear-gradient(135deg, rgba(34,197,94,0.15), rgba(34,197,94,0.05))',
        WebkitBackgroundClip: 'text',
        WebkitTextFillColor: 'transparent',
        backgroundClip: 'text',
        lineHeight: 1,
        letterSpacing: '-0.04em',
        filter: 'drop-shadow(0 0 30px rgba(34,197,94,0.15))',
      }}>404</h1>
      <h2 style={{
        fontSize: '1.375rem', fontWeight: 800,
        color: 'var(--text-primary)',
        marginTop: '-1.5rem',
        letterSpacing: '-0.02em',
      }}>Page Not Found</h2>
      <p style={{
        color: 'var(--text-muted)',
        maxWidth: '360px',
        lineHeight: 1.65,
        fontSize: '0.9rem',
      }}>
        The page you're looking for doesn't exist or has been moved.
      </p>
      <button
        onClick={() => navigate('/dashboard')}
        style={{
          display: 'inline-flex', alignItems: 'center', gap: '0.5rem',
          padding: '0.8rem 1.75rem',
          background: 'linear-gradient(135deg, #22c55e, #16a34a)',
          color: '#020b05', border: 'none', borderRadius: '12px',
          fontWeight: 700, fontSize: '0.9rem', cursor: 'pointer',
          fontFamily: 'inherit',
          boxShadow: '0 4px 20px rgba(34,197,94,0.4)',
          transition: 'all 0.3s cubic-bezier(0.4,0,0.2,1)',
        }}
        onMouseEnter={e => {
          e.currentTarget.style.transform = 'translateY(-2px) scale(1.02)';
          e.currentTarget.style.boxShadow = '0 8px 30px rgba(34,197,94,0.55)';
        }}
        onMouseLeave={e => {
          e.currentTarget.style.transform = '';
          e.currentTarget.style.boxShadow = '0 4px 20px rgba(34,197,94,0.4)';
        }}
      >
        <Home size={16} /> Back to Dashboard
      </button>
    </div>
  );
}
