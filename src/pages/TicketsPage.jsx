import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Plus, Search, Filter, RefreshCw, Ticket as TicketIcon,
  Clock, ChevronRight, SlidersHorizontal, X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { StatusBadge, PriorityBadge } from '../components/common/Badge';
import toast from 'react-hot-toast';
import './TicketsPage.css';

const STATUSES = ['All', 'Pending', 'In Progress', 'Completed', 'Cancelled'];
const PRIORITIES = ['All', 'Low', 'Medium', 'High', 'Critical'];
const ISSUE_TYPES = [
  'All', 'Hardware', 'Software', 'Network', 'Printer', 'Email',
  'Access', 'Password Reset', 'Phone/VoIP', 'Other',
];

function timeAgo(date) {
  const diff = (Date.now() - new Date(date)) / 1000;
  if (diff < 60) return 'just now';
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return `${Math.floor(diff / 86400)}d ago`;
}

export default function TicketsPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showFilters, setShowFilters] = useState(false);

  const [filters, setFilters] = useState({
    search: '',
    status: 'All',
    priority: 'All',
    issueType: 'All',
  });

  const fetchTickets = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      if (filters.status !== 'All') params.status = filters.status;
      if (filters.priority !== 'All') params.priority = filters.priority;
      if (filters.issueType !== 'All') params.issueType = filters.issueType;
      if (filters.search) params.search = filters.search;

      const { data } = await api.get('/tickets', { params });
      const raw = data.tickets || data;
      // normalize userId → createdBy for display
      const normalized = Array.isArray(raw)
        ? raw.map((t) => ({ ...t, createdBy: t.createdBy || t.userId }))
        : [];
      setTickets(normalized);
    } catch {
      toast.error('Failed to load tickets');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    fetchTickets();
  }, [fetchTickets]);

  const activeFilterCount = [
    filters.status !== 'All',
    filters.priority !== 'All',
    filters.issueType !== 'All',
  ].filter(Boolean).length;

  return (
    <div className="tickets-page">
      {/* Page header */}
      <div className="page-header">
        <div>
          <h1 className="page-title">
            <TicketIcon size={22} />
            {user?.role === 'staff' ? 'My Tickets' : 'All Tickets'}
          </h1>
          <p className="page-sub">Manage and track IT support requests</p>
        </div>
        <div className="page-header-actions">
          <button className="btn-icon" onClick={fetchTickets} title="Refresh">
            <RefreshCw size={16} />
          </button>
          {user?.role === 'staff' && (
            <button className="btn-primary" onClick={() => navigate('/tickets/new')}>
              <Plus size={16} /> New Ticket
            </button>
          )}
        </div>
      </div>

      {/* Search + filter bar */}
      <div className="tickets-toolbar">
        <div className="search-box">
          <Search size={16} />
          <input
            type="text"
            placeholder="Search by title, ticket ID, department…"
            value={filters.search}
            onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value }))}
          />
          {filters.search && (
            <button onClick={() => setFilters((f) => ({ ...f, search: '' }))}>
              <X size={14} />
            </button>
          )}
        </div>

        <button
          className={`btn-filter ${showFilters ? 'active' : ''}`}
          onClick={() => setShowFilters((v) => !v)}
        >
          <SlidersHorizontal size={16} />
          Filters
          {activeFilterCount > 0 && (
            <span className="filter-badge">{activeFilterCount}</span>
          )}
        </button>
      </div>

      {/* Expanded filters */}
      {showFilters && (
        <div className="filters-panel glass-card">
          <div className="filter-group">
            <label>Status</label>
            <div className="filter-pills">
              {STATUSES.map((s) => (
                <button
                  key={s}
                  className={`pill ${filters.status === s ? 'active' : ''}`}
                  onClick={() => setFilters((f) => ({ ...f, status: s }))}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
          <div className="filter-group">
            <label>Priority</label>
            <div className="filter-pills">
              {PRIORITIES.map((p) => (
                <button
                  key={p}
                  className={`pill ${filters.priority === p ? 'active' : ''}`}
                  onClick={() => setFilters((f) => ({ ...f, priority: p }))}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>
          <div className="filter-group">
            <label>Issue Type</label>
            <div className="filter-pills">
              {ISSUE_TYPES.map((t) => (
                <button
                  key={t}
                  className={`pill ${filters.issueType === t ? 'active' : ''}`}
                  onClick={() => setFilters((f) => ({ ...f, issueType: t }))}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Tickets list */}
      {loading ? (
        <div className="tickets-skeleton">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="skeleton-row" />
          ))}
        </div>
      ) : tickets.length === 0 ? (
        <div className="empty-state glass-card">
          <TicketIcon size={48} />
          <h3>No tickets found</h3>
          <p>Try adjusting your filters or create a new ticket</p>
          {user?.role === 'staff' && (
            <button className="btn-primary" onClick={() => navigate('/tickets/new')}>
              <Plus size={16} /> Create First Ticket
            </button>
          )}
        </div>
      ) : (
        <div className="tickets-list glass-card">
          <div className="tickets-list-header">
            <span>Ticket</span>
            <span>Dept</span>
            <span>Priority</span>
            <span>Status</span>
            <span>Assigned</span>
            <span>Created</span>
            <span></span>
          </div>
          {tickets.map((t) => (
            <div
              key={t._id}
              className="ticket-row"
              onClick={() => navigate(`/tickets/${t._id}`)}
            >
              <div className="ticket-info">
                <span className="ticket-num">{t.ticketNumber || `#${t._id.slice(-6).toUpperCase()}`}</span>
                <span className="ticket-title">{t.title}</span>
                <span className="ticket-type-chip">{t.issueType}</span>
              </div>
              <span className="ticket-dept">{t.department || t.createdBy?.department || t.userId?.department || '—'}</span>
              <span><PriorityBadge priority={t.priority} /></span>
              <span><StatusBadge status={t.status} /></span>
              <span className="ticket-assigned">
                {t.assignedTo ? t.assignedTo.name : <span className="unassigned">Unassigned</span>}
              </span>
              <span className="ticket-time">
                <Clock size={12} /> {timeAgo(t.createdAt)}
              </span>
              <ChevronRight size={16} className="row-arrow" />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
