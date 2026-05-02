import { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft, Clock, User, AlertTriangle, CheckCircle,
  Upload, Star, MessageSquare, RefreshCw, ChevronDown,
  Loader, ExternalLink, Shield, Cpu,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { StatusBadge, PriorityBadge } from '../components/common/Badge';
import Avatar from '../components/common/Avatar';
import toast from 'react-hot-toast';
import './TicketDetailPage.css';

function timeAgo(date) {
  const diff = (Date.now() - new Date(date)) / 1000;
  if (diff < 60) return 'just now';
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return new Date(date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

const STATUS_FLOW = {
  it: ['Pending', 'In Progress', 'Completed', 'Cancelled'],
  admin: ['Pending', 'In Progress', 'Completed', 'Cancelled'],
  staff: [],
};

function StarRating({ value, onChange, disabled }) {
  const [hover, setHover] = useState(0);
  return (
    <div className="star-rating">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          disabled={disabled}
          className={`star-btn ${star <= (hover || value) ? 'filled' : ''}`}
          onMouseEnter={() => !disabled && setHover(star)}
          onMouseLeave={() => !disabled && setHover(0)}
          onClick={() => !disabled && onChange(star)}
        >
          <Star size={24} fill={star <= (hover || value) ? 'currentColor' : 'none'} />
        </button>
      ))}
    </div>
  );
}

export default function TicketDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [ticket, setTicket] = useState(null);
  const [itStaff, setItStaff] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusUpdating, setStatusUpdating] = useState(false);
  const [assignUpdating, setAssignUpdating] = useState(false);
  const [proofFile, setProofFile] = useState(null);
  const [proofUploading, setProofUploading] = useState(false);
  const [ratingVal, setRatingVal] = useState(0);
  const [ratingComment, setRatingComment] = useState('');
  const [ratingSubmitting, setRatingSubmitting] = useState(false);
  const [hasRated, setHasRated] = useState(false);

  const fetchTicket = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get(`/tickets/${id}`);
      // Normalize: backend may use userId or createdBy
      const normalized = {
        ...data.ticket || data,
        createdBy: (data.ticket || data).createdBy || (data.ticket || data).userId,
      };
      setTicket(normalized);
      const rating = normalized.rating;
      if (rating && (rating.score || rating.stars)) {
        setHasRated(true);
        setRatingVal(rating.score || rating.stars || 0);
      }
    } catch {
      toast.error('Ticket not found');
      navigate('/tickets');
    } finally {
      setLoading(false);
    }
  }, [id, navigate]);

  useEffect(() => {
    fetchTicket();
    if (user?.role !== 'staff') {
      api.get('/users/it-staff')
        .then(({ data }) => setItStaff(data.staff || data))
        .catch(() => {});
    }
  }, [fetchTicket, user]);

  const updateStatus = async (newStatus) => {
    setStatusUpdating(true);
    // Map UI status names to what backend accepts
    const statusMap = { 'Cancelled': 'Rejected' };
    const backendStatus = statusMap[newStatus] || newStatus;
    try {
      const { data } = await api.patch(`/tickets/${id}/status`, { status: backendStatus });
      const raw = data.ticket || data;
      setTicket({ ...raw, createdBy: raw.createdBy || raw.userId });
      toast.success(`Status updated to ${newStatus}`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update status');
    } finally {
      setStatusUpdating(false);
    }
  };

  const assignTicket = async (staffId) => {
    setAssignUpdating(true);
    try {
      const { data } = await api.patch(`/tickets/${id}/assign`, { assignedTo: staffId });
      const raw = data.ticket || data;
      setTicket({ ...raw, createdBy: raw.createdBy || raw.userId });
      toast.success('Ticket assigned successfully');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to assign');
    } finally {
      setAssignUpdating(false);
    }
  };

  const handleProofUpload = async () => {
    if (!proofFile) return;
    setProofUploading(true);
    const formData = new FormData();
    formData.append('proof', proofFile);
    try {
      const { data } = await api.patch(`/tickets/${id}/proof`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      const raw = data.ticket || data;
      setTicket({ ...raw, createdBy: raw.createdBy || raw.userId });
      setProofFile(null);
      toast.success('Proof uploaded successfully');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Upload failed');
    } finally {
      setProofUploading(false);
    }
  };

  const submitRating = async () => {
    if (!ratingVal) return toast.error('Please select a star rating');
    setRatingSubmitting(true);
    try {
      // backend uses 'score' field
      const { data } = await api.post(`/tickets/${id}/rate`, {
        score: ratingVal,
        comment: ratingComment,
      });
      const raw = data.ticket || data;
      setTicket({ ...raw, createdBy: raw.createdBy || raw.userId });
      setHasRated(true);
      toast.success('Thank you for your feedback!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to submit rating');
    } finally {
      setRatingSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="ticket-detail-loading">
        <Loader size={32} className="spin-anim" />
        <p>Loading ticket…</p>
      </div>
    );
  }

  if (!ticket) return null;

  const canChangeStatus = user?.role === 'it' || user?.role === 'admin';
  const canAssign = user?.role === 'admin';
  // proof: backend key is imageProof.url
  const proofUrl = ticket.proof || ticket.imageProof?.url;
  const canUploadProof = (user?.role === 'it' || user?.role === 'admin') && ticket.status === 'Completed';
  const canRate = user?.role === 'staff' && ticket.status === 'Completed' && !hasRated;
  const isOverdue = ticket.slaDeadline && new Date(ticket.slaDeadline) < new Date() && ticket.status !== 'Completed';
  // Rating: backend stores as {score, comment} or {stars, comment}
  const ratingData = ticket.rating?.score || ticket.rating?.stars ? ticket.rating : null;

  return (
    <div className="ticket-detail-page">
      {/* Back + header */}
      <div className="detail-header">
        <button className="btn-back" onClick={() => navigate('/tickets')}>
          <ArrowLeft size={16} /> Back
        </button>
        <div className="detail-header-info">
          <div className="detail-title-row">
            <span className="ticket-mono">{ticket.ticketNumber}</span>
            <StatusBadge status={ticket.status} />
            <PriorityBadge priority={ticket.priority} />
            {isOverdue && (
              <span className="overdue-chip">
                <AlertTriangle size={12} /> Overdue
              </span>
            )}
          </div>
          <h1 className="detail-title">{ticket.title}</h1>
        </div>
        <button className="btn-refresh" onClick={fetchTicket}>
          <RefreshCw size={15} />
        </button>
      </div>

      <div className="detail-layout">
        {/* Main content */}
        <div className="detail-main">

          {/* Description card */}
          <div className="detail-card">
            <h3 className="card-section-title">
              <MessageSquare size={15} /> Description
            </h3>
            <p className="ticket-description">{ticket.description}</p>
            <div className="ticket-meta-chips">
              <span className="meta-chip"><Cpu size={12} />{ticket.issueType}</span>
              {ticket.location && <span className="meta-chip">📍 {ticket.location}</span>}
              {ticket.contactPhone && <span className="meta-chip">📞 {ticket.contactPhone}</span>}
            </div>
          </div>

          {/* Proof of resolution */}
          {(proofUrl || canUploadProof) && (
            <div className="detail-card">
              <h3 className="card-section-title">
                <CheckCircle size={15} /> Proof of Resolution
              </h3>
              {proofUrl ? (
                <a
                  href={proofUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="proof-link"
                >
                  <ExternalLink size={14} /> View uploaded proof
                </a>
              ) : (
                <div className="upload-zone">
                  <input
                    id="proof-upload"
                    type="file"
                    accept="image/*,application/pdf"
                    style={{ display: 'none' }}
                    onChange={(e) => setProofFile(e.target.files[0])}
                  />
                  <label htmlFor="proof-upload" className="upload-label">
                    <Upload size={20} />
                    {proofFile ? proofFile.name : 'Click to select proof image or PDF'}
                  </label>
                  {proofFile && (
                    <button
                      className="btn-upload"
                      onClick={handleProofUpload}
                      disabled={proofUploading}
                    >
                      {proofUploading ? <span className="spinner" /> : <><Upload size={14} /> Upload</>}
                    </button>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Rating */}
          {(ticket.status === 'Completed') && (
            <div className="detail-card">
              <h3 className="card-section-title">
                <Star size={15} /> Service Rating
              </h3>
              {hasRated || ratingData ? (
                <div className="rating-display">
                  <StarRating value={ratingData?.score || ratingData?.stars || ratingVal} onChange={() => {}} disabled />
                  <span className="rating-num">{ratingData?.score || ratingData?.stars || ratingVal}/5</span>
                  {ratingData?.comment && (
                    <p className="rating-comment">"{ratingData.comment}"</p>
                  )}
                </div>
              ) : canRate ? (
                <div className="rating-form">
                  <p className="rating-prompt">How satisfied are you with the resolution?</p>
                  <StarRating value={ratingVal} onChange={setRatingVal} />
                  <textarea
                    className="rating-comment-input"
                    placeholder="Optional: share your feedback…"
                    rows={3}
                    value={ratingComment}
                    onChange={(e) => setRatingComment(e.target.value)}
                  />
                  <button
                    className="btn-primary"
                    onClick={submitRating}
                    disabled={ratingSubmitting || !ratingVal}
                  >
                    {ratingSubmitting ? <span className="spinner" /> : 'Submit Rating'}
                  </button>
                </div>
              ) : (
                <p className="text-muted-sm">No rating submitted yet.</p>
              )}
            </div>
          )}

          {/* Activity log */}
          {ticket.activityLog?.length > 0 && (
            <div className="detail-card">
              <h3 className="card-section-title">
                <Clock size={15} /> Activity Log
              </h3>
              <div className="activity-timeline">
                {[...ticket.activityLog].reverse().map((log, i) => (
                  <div key={i} className="activity-item">
                    <div className="activity-dot" />
                    <div className="activity-content">
                      <p className="activity-action">{log.action}</p>
                      <div className="activity-meta">
                        <span>{log.performedBy?.name || 'System'}</span>
                        <span>·</span>
                        <span>{timeAgo(log.timestamp)}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Sidebar info */}
        <div className="detail-sidebar">

          {/* Status update */}
          {canChangeStatus && (
            <div className="detail-card">
              <h3 className="card-section-title">
                <Shield size={15} /> Update Status
              </h3>
              <div className="status-btn-group">
                {STATUS_FLOW.it.map((s) => (
                  <button
                    key={s}
                    className={`status-btn ${ticket.status === s ? 'active' : ''}`}
                    onClick={() => ticket.status !== s && updateStatus(s)}
                    disabled={statusUpdating || ticket.status === s}
                  >
                    {statusUpdating && ticket.status !== s ? (
                      <span className="spinner-xs" />
                    ) : null}
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Assign ticket */}
          {canAssign && (
            <div className="detail-card">
              <h3 className="card-section-title">
                <User size={15} /> Assign IT Staff
              </h3>
              <div className="select-wrapper">
                <select
                  className="form-select-sm"
                  value={ticket.assignedTo?._id || ''}
                  onChange={(e) => assignTicket(e.target.value)}
                  disabled={assignUpdating}
                >
                  <option value="">— Unassigned —</option>
                  {itStaff.map((s) => (
                    <option key={s._id} value={s._id}>{s.name}</option>
                  ))}
                </select>
                <ChevronDown size={14} className="select-icon" />
              </div>
            </div>
          )}

          {/* Ticket info */}
          <div className="detail-card">
            <h3 className="card-section-title">
              <AlertTriangle size={15} /> Ticket Info
            </h3>
            <ul className="info-list">
              <li>
                <span>Raised by</span>
                <div className="info-user">
                  <Avatar name={ticket.createdBy?.name} size="xs" role={ticket.createdBy?.role} />
                  <span>{ticket.createdBy?.name || '—'}</span>
                </div>
              </li>
              <li>
                <span>Department</span>
                <span>{ticket.department || ticket.createdBy?.department || '—'}</span>
              </li>
              <li>
                <span>Assigned to</span>
                {ticket.assignedTo ? (
                  <div className="info-user">
                    <Avatar name={ticket.assignedTo?.name} size="xs" role="it" />
                    <span>{ticket.assignedTo?.name}</span>
                  </div>
                ) : (
                  <span className="text-muted-sm">Unassigned</span>
                )}
              </li>
              <li>
                <span>Created</span>
                <span>{timeAgo(ticket.createdAt)}</span>
              </li>
              {ticket.slaDeadline && (
                <li>
                  <span>SLA Deadline</span>
                  <span className={isOverdue ? 'overdue-text' : ''}>
                    {new Date(ticket.slaDeadline).toLocaleString('en-IN', {
                      day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit',
                    })}
                  </span>
                </li>
              )}
              {ticket.resolvedAt && (
                <li>
                  <span>Resolved</span>
                  <span>{timeAgo(ticket.resolvedAt)}</span>
                </li>
              )}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
