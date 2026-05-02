import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, Ticket, PlusCircle, ShieldCheck,
  LogOut, Cpu, ChevronRight, X, User,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import Avatar from '../common/Avatar';
import './Sidebar.css';

const NAV_ITEMS = [
  { to: '/dashboard',  icon: LayoutDashboard, label: 'Dashboard',   roles: ['staff', 'it', 'admin'] },
  { to: '/tickets',    icon: Ticket,          label: 'All Tickets', roles: ['staff', 'it', 'admin'] },
  { to: '/tickets/new',icon: PlusCircle,      label: 'New Ticket',  roles: ['staff', 'admin'] },
  { to: '/profile',    icon: User,            label: 'My Profile',  roles: ['staff', 'it', 'admin'] },
  { to: '/admin',      icon: ShieldCheck,     label: 'Admin Panel', roles: ['admin'] },
];

export default function Sidebar({ isOpen, onClose }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const visibleItems = NAV_ITEMS.filter((item) =>
    item.roles.includes(user?.role)
  );

  return (
    <>
      {/* Mobile overlay */}
      {isOpen && <div className="sidebar-overlay" onClick={onClose} />}

      <aside className={`sidebar ${isOpen ? 'sidebar-open' : ''}`}>
        {/* Logo */}
        <div className="sidebar-logo">
          <div className="sidebar-logo-icon">
            <Cpu size={20} />
          </div>
          <div className="sidebar-logo-text">
            <span className="sidebar-logo-title">MedDesk</span>
            <span className="sidebar-logo-sub">IT Helpdesk</span>
          </div>
          <button className="sidebar-close-btn" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        {/* User Card */}
        <div className="sidebar-user">
          <Avatar name={user?.name} size="md" role={user?.role} />
          <div className="sidebar-user-info">
            <p className="sidebar-user-name">{user?.name}</p>
            <span className={`sidebar-user-role role-${user?.role}`}>
              {user?.role?.toUpperCase()}
            </span>
          </div>
        </div>

        {/* Navigation */}
        <nav className="sidebar-nav">
          <p className="sidebar-nav-label">Menu</p>
          {visibleItems.map(({ to, icon: Icon, label }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `sidebar-nav-item ${isActive ? 'sidebar-nav-item--active' : ''}`
              }
              onClick={onClose}
            >
              <Icon size={18} className="sidebar-nav-icon" />
              <span>{label}</span>
              <ChevronRight size={14} className="sidebar-nav-arrow" />
            </NavLink>
          ))}
        </nav>

        {/* Bottom area */}
        <div className="sidebar-bottom">
          <div className="sidebar-divider" />
          <button className="sidebar-logout" onClick={handleLogout}>
            <LogOut size={16} />
            <span>Sign Out</span>
          </button>
          <p className="sidebar-version">v1.0.0 · MedDesk</p>
        </div>
      </aside>
    </>
  );
}
