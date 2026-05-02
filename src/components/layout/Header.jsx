import { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Menu, Bell, Search, LogOut, User, Settings, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import Avatar from '../common/Avatar';
import './Header.css';

const PAGE_TITLES = {
  '/dashboard': 'Dashboard',
  '/tickets': 'Tickets',
  '/tickets/new': 'New Ticket',
  '/admin': 'Admin Panel',
};

export default function Header({ onMenuClick }) {
  const { user, logout } = useAuth();
  const socketCtx = useSocket();
  const navigate = useNavigate();
  const location = useLocation();

  const [notifications, setNotifications] = useState([]);
  const [showNotifs, setShowNotifs] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const notifsRef = useRef(null);
  const profileRef = useRef(null);

  // Listen for real-time ticket events using the event bus
  useEffect(() => {
    if (!socketCtx?.on) return;

    const addNotif = (ticket, message) => {
      setNotifications((prev) => [
        {
          id: Date.now(),
          message,
          ticketId: ticket._id,
          ticketNumber: ticket.ticketNumber,
          time: new Date(),
          read: false,
        },
        ...prev.slice(0, 9),
      ]);
    };

    const unsubs = [
      socketCtx.on('ticket:created',       (t) => addNotif(t, `New ticket ${t.ticketNumber || ''} created`)),
      socketCtx.on('ticket:assigned',      (t) => addNotif(t, `Ticket ${t.ticketNumber || ''} assigned`)),
      socketCtx.on('ticket:statusChanged', (t) => addNotif(t, `${t.ticketNumber || 'Ticket'} → ${t.status}`)),
      socketCtx.on('ticket:rated',         (t) => addNotif(t, `${t.ticketNumber || 'Ticket'} received a rating`)),
    ];

    return () => unsubs.forEach((u) => u());
  }, [socketCtx]);

  // Close dropdowns on outside click
  useEffect(() => {
    const handler = (e) => {
      if (notifsRef.current && !notifsRef.current.contains(e.target)) setShowNotifs(false);
      if (profileRef.current && !profileRef.current.contains(e.target)) setShowProfile(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const unreadCount = notifications.filter((n) => !n.read).length;
  const pageTitle = PAGE_TITLES[location.pathname] || 'MedDesk';

  const markAllRead = () =>
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const handleSearch = (e) => {
    if (e.key === 'Enter' && searchQuery.trim()) {
      navigate(`/tickets?search=${encodeURIComponent(searchQuery.trim())}`);
      setSearchQuery('');
    }
  };

  return (
    <header className="header">
      {/* Left */}
      <div className="header-left">
        <button className="header-menu-btn" onClick={onMenuClick} aria-label="Toggle sidebar">
          <Menu size={20} />
        </button>
        <div className="header-breadcrumb">
          <span className="header-page-title">{pageTitle}</span>
        </div>
      </div>

      {/* Center — Search */}
      <div className="header-search">
        <Search size={15} className="header-search-icon" />
        <input
          type="text"
          placeholder="Search tickets..."
          className="header-search-input"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          onKeyDown={handleSearch}
        />
        {searchQuery && (
          <button className="header-search-clear" onClick={() => setSearchQuery('')}>
            <X size={13} />
          </button>
        )}
      </div>

      {/* Right */}
      <div className="header-right">
        {/* Notifications */}
        <div ref={notifsRef} className="header-dropdown-wrap">
          <button
            className="header-icon-btn"
            onClick={() => { setShowNotifs((v) => !v); setShowProfile(false); }}
            aria-label="Notifications"
          >
            <Bell size={18} />
            {unreadCount > 0 && (
              <span className="header-badge">{unreadCount > 9 ? '9+' : unreadCount}</span>
            )}
          </button>

          {showNotifs && (
            <div className="header-dropdown notif-dropdown animate-fade-up">
              <div className="notif-header">
                <span>Notifications</span>
                {unreadCount > 0 && (
                  <button className="notif-mark-read" onClick={markAllRead}>
                    Mark all read
                  </button>
                )}
              </div>
              {notifications.length === 0 ? (
                <div className="notif-empty">
                  <Bell size={28} />
                  <p>No notifications yet</p>
                </div>
              ) : (
                <div className="notif-list">
                  {notifications.map((n) => (
                    <div
                      key={n.id}
                      className={`notif-item ${!n.read ? 'notif-item--unread' : ''}`}
                      onClick={() => {
                        navigate(`/tickets/${n.ticketId}`);
                        setShowNotifs(false);
                      }}
                    >
                      <div className="notif-dot" />
                      <div className="notif-content">
                        <p className="notif-message">{n.message}</p>
                        <span className="notif-time">
                          {new Date(n.time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Profile */}
        <div ref={profileRef} className="header-dropdown-wrap">
          <button
            className="header-profile-btn"
            onClick={() => { setShowProfile((v) => !v); setShowNotifs(false); }}
          >
            <Avatar name={user?.name} size="sm" role={user?.role} />
            <span className="header-profile-name">{user?.name?.split(' ')[0]}</span>
          </button>

          {showProfile && (
            <div className="header-dropdown profile-dropdown animate-fade-up">
              <div className="profile-header">
                <Avatar name={user?.name} size="lg" role={user?.role} />
                <div>
                  <p className="profile-name">{user?.name}</p>
                  <p className="profile-email">{user?.email}</p>
                  <span className={`sidebar-user-role role-${user?.role}`}>
                    {user?.role?.toUpperCase()}
                  </span>
                </div>
              </div>
              <div className="profile-divider" />
              <button className="profile-menu-item" onClick={() => { setShowProfile(false); navigate('/profile'); }}>
                <User size={15} /> My Profile
              </button>
              <button className="profile-menu-item" onClick={() => { setShowProfile(false); navigate('/profile'); }}>
                <Settings size={15} /> Settings
              </button>
              <div className="profile-divider" />
              <button className="profile-menu-item profile-menu-item--danger" onClick={handleLogout}>
                <LogOut size={15} /> Sign Out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
