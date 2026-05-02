import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Ticket, Clock, CheckCircle, AlertTriangle,
  PlusCircle, ArrowRight, TrendingUp,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import api from '../services/api';
import { StatusBadge, PriorityBadge } from '../components/common/Badge';
import './DashboardPage.css';

function timeAgo(date) {
  const diff = (Date.now() - new Date(date)) / 1000;
  if (diff < 60) return 'just now';
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return new Date(date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
}

const GREETING = () => {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
};

export default function DashboardPage() {
  const { user } = useAuth();
  const socketCtx = useSocket();
  const navigate = useNavigate();

  const [stats, setStats]               = useState({ total: 0, pending: 0, inProgress: 0, completed: 0, overdue: 0 });
  const [recentTickets, setRecentTickets] = useState([]);
  const [loading, setLoading]           = useState(true);

  const fetchData = async () => {
    try {
      // Fetch recent tickets (limit 6)
      const { data } = await api.get('/tickets', { params: { limit: 6 } });
      const tickets = data.tickets || [];
      setRecentTickets(tickets.map((t) => ({ ...t, createdBy: t.createdBy || t.userId })));

      // For stats, use pagination total + filter counts
      const total = data.pagination?.total ?? tickets.length;

      // Fetch counts by status in parallel
      const [pendingRes, inProgRes, completedRes] = await Promise.all([
        api.get('/tickets', { params: { status: 'Pending',     limit: 1 } }),
        api.get('/tickets', { params: { status: 'In Progress', limit: 1 } }),
        api.get('/tickets', { params: { status: 'Completed',   limit: 1 } }),
      ]);

      setStats({
        total,
        pending:    pendingRes.data.pagination?.total    ?? 0,
        inProgress: inProgRes.data.pagination?.total     ?? 0,
        completed:  completedRes.data.pagination?.total  ?? 0,
      });
    } catch (_) {
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Refresh stats on any real-time ticket event
  useEffect(() => {
    if (!socketCtx?.on) return;
    const events = ['ticket:created', 'ticket:assigned', 'ticket:statusChanged'];
    const unsubs = events.map((e) => socketCtx.on(e, () => fetchData()));
    return () => unsubs.forEach((u) => u());
  }, [socketCtx]);

  const STAT_CARDS = [
    {
      key: 'total',
      label: user?.role === 'staff' ? 'My Tickets' : 'Total Tickets',
      icon: Ticket,
      color: 'primary',
    },
    { key: 'pending',    label: user?.role === 'it' ? 'Unassigned' : 'Pending',    icon: Clock,         color: 'warning' },
    { key: 'inProgress', label: user?.role === 'it' ? 'In My Queue' : 'In Progress', icon: TrendingUp,    color: 'info' },
    { key: 'completed',  label: 'Resolved',   icon: CheckCircle,  color: 'success' },
  ];

  return (
    <div className="dashboard animate-fade-up">
      {/* Greeting */}
      <div className="dashboard-greeting">
        <div>
          <h1 className="dashboard-hello">
            {GREETING()}, <span className="dashboard-name">{user?.name?.split(' ')[0]}</span>
          </h1>
          <p className="dashboard-sub">
            {user?.role === 'staff'
              ? "Here's an overview of your IT support tickets."
              : user?.role === 'it'
              ? 'Review and resolve open tickets assigned to you.'
              : 'Monitor all helpdesk activity and performance.'}
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
          {user?.role !== 'it' && (
            <button className="btn btn-primary" onClick={() => navigate('/tickets/new')}>
              <PlusCircle size={16} /> New Ticket
            </button>
          )}
          <button className="btn btn-secondary" onClick={() => navigate('/tickets')}>
            <Ticket size={16} /> All Tickets
          </button>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="dashboard-stats">
        {STAT_CARDS.map(({ key, label, icon: Icon, color }) => (
          <div key={key} className={`stat-card stat-card--${color} glass-card`}>
            <div className="stat-icon-wrap">
              <Icon size={20} />
            </div>
            <div className="stat-body">
              <p className="stat-value">
                {loading ? <span className="stat-skeleton" /> : stats[key]}
              </p>
              <p className="stat-label">{label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Recent Tickets */}
      <div className="dashboard-section glass-card">
        <div className="section-header">
          <h2 className="section-title">Recent Tickets</h2>
          <button className="btn btn-secondary btn-sm" onClick={() => navigate('/tickets')}>
            View all <ArrowRight size={13} />
          </button>
        </div>

        {loading ? (
          <div className="table-skeleton">
            {[...Array(4)].map((_, i) => <div key={i} className="skeleton-row" />)}
          </div>
        ) : recentTickets.length === 0 ? (
          <div className="empty-state">
            <Ticket size={40} />
            <p>No tickets yet</p>
            {user?.role !== 'it' && (
              <button className="btn btn-primary btn-sm" onClick={() => navigate('/tickets/new')}>
                Raise your first ticket
              </button>
            )}
          </div>
        ) : (
          <div className="tickets-table-wrap">
            <table className="tickets-table">
              <thead>
                <tr>
                  <th>Ticket #</th>
                  <th>Title</th>
                  <th>Type</th>
                  <th>Priority</th>
                  <th>Status</th>
                  <th>Created</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {recentTickets.map((t) => (
                  <tr key={t._id} onClick={() => navigate(`/tickets/${t._id}`)}>
                    <td><span className="ticket-num">{t.ticketNumber}</span></td>
                    <td>
                      <span className="ticket-issue">{t.title || t.issueType}</span>
                      {t.department && <span className="ticket-location">{t.department}</span>}
                    </td>
                    <td><span className="ticket-type-tag">{t.issueType}</span></td>
                    <td><PriorityBadge priority={t.priority} /></td>
                    <td><StatusBadge status={t.status} /></td>
                    <td className="ticket-date">{timeAgo(t.createdAt)}</td>
                    <td><ArrowRight size={14} className="ticket-arrow" /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Quick actions for admin */}
      {user?.role === 'admin' && (
        <div className="dashboard-quick-actions glass-card">
          <h2 className="section-title">Quick Actions</h2>
          <div className="quick-actions-grid">
            <button className="quick-action-btn" onClick={() => navigate('/admin')}>
              <AlertTriangle size={20} />
              <span>Analytics</span>
            </button>
            <button className="quick-action-btn" onClick={() => navigate('/tickets?status=Pending')}>
              <Clock size={20} />
              <span>Pending</span>
            </button>
            <button className="quick-action-btn" onClick={() => navigate('/tickets?priority=Critical')}>
              <AlertTriangle size={20} style={{ color: '#ef4444' }} />
              <span>Critical</span>
            </button>
            <button className="quick-action-btn" onClick={() => navigate('/tickets')}>
              <Ticket size={20} />
              <span>All Tickets</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
