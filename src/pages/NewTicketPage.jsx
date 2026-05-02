import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Send, AlertTriangle, ChevronDown, FileText,
  Cpu, Wifi, Printer, Mail, Key, Phone, HardDrive, HelpCircle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import toast from 'react-hot-toast';
import './NewTicketPage.css';

const ISSUE_TYPES = [
  { value: 'Hardware',        icon: HardDrive,    color: '#f59e0b' },
  { value: 'Software',        icon: Cpu,          color: '#6366f1' },
  { value: 'Network',         icon: Wifi,         color: '#22d3ee' },
  { value: 'Printer',         icon: Printer,      color: '#10b981' },
  { value: 'Email',           icon: Mail,         color: '#8b5cf6' },
  { value: 'Access',          icon: Key,          color: '#f43f5e' },
  { value: 'Password Reset',  icon: Key,          color: '#ec4899' },
  { value: 'Phone/VoIP',      icon: Phone,        color: '#06b6d4' },
  { value: 'Other',           icon: HelpCircle,   color: '#6b7280' },
];

const PRIORITIES = [
  { value: 'Low',      color: '#10b981', desc: 'Non-urgent, can wait a few days' },
  { value: 'Medium',   color: '#f59e0b', desc: 'Affects work but has a workaround' },
  { value: 'High',     color: '#f97316', desc: 'Significantly impacts productivity' },
  { value: 'Critical', color: '#ef4444', desc: 'System down, immediate action needed' },
];

const DEPARTMENTS = [
  'ICU', 'Emergency', 'Radiology', 'Cardiology', 'Pathology',
  'Pharmacy', 'Administration', 'Reception', 'Operation Theatre',
  'Outpatient', 'Inpatient', 'Billing', 'HR', 'IT', 'Other',
];

export default function NewTicketPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    title: '',
    description: '',
    issueType: '',
    priority: 'Medium',
    department: user?.department || '',
    location: '',
    contactPhone: user?.phone || '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState({});

  const set = (key, val) => {
    setForm((f) => ({ ...f, [key]: val }));
    setErrors((e) => ({ ...e, [key]: '' }));
  };

  const validate = () => {
    const errs = {};
    if (!form.title.trim()) errs.title = 'Title is required';
    if (form.title.length > 120) errs.title = 'Title too long (max 120 chars)';
    if (!form.description.trim()) errs.description = 'Description is required';
    if (form.description.length < 20) errs.description = 'Please describe the issue in more detail (min 20 chars)';
    if (!form.issueType) errs.issueType = 'Select an issue type';
    if (!form.department) errs.department = 'Department is required';
    return errs;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      toast.error('Please fix the errors before submitting');
      return;
    }

    setSubmitting(true);
    try {
      const { data } = await api.post('/tickets', form);
      toast.success(`Ticket ${data.ticketNumber || ''} created successfully!`);
      navigate('/tickets');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create ticket');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="new-ticket-page">
      <div className="page-header">
        <div>
          <h1 className="page-title">
            <FileText size={22} />
            Raise New Ticket
          </h1>
          <p className="page-sub">Describe your IT issue and we'll get it resolved ASAP</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="ticket-form" noValidate>
        <div className="form-grid">

          {/* Left column */}
          <div className="form-left">

            {/* Issue type selector */}
            <div className={`form-group ${errors.issueType ? 'has-error' : ''}`}>
              <label className="form-label">Issue Type *</label>
              <div className="issue-type-grid">
                {ISSUE_TYPES.map(({ value, icon: Icon, color }) => (
                  <button
                    key={value}
                    type="button"
                    className={`issue-type-card ${form.issueType === value ? 'selected' : ''}`}
                    style={{ '--issue-color': color }}
                    onClick={() => set('issueType', value)}
                  >
                    <Icon size={20} />
                    <span>{value}</span>
                  </button>
                ))}
              </div>
              {errors.issueType && <p className="form-error">{errors.issueType}</p>}
            </div>

            {/* Title */}
            <div className={`form-group ${errors.title ? 'has-error' : ''}`}>
              <label className="form-label">Title *</label>
              <input
                className="form-input"
                type="text"
                placeholder="Brief summary of the issue (e.g. 'Printer not responding in ICU')"
                value={form.title}
                onChange={(e) => set('title', e.target.value)}
                maxLength={120}
              />
              <div className="input-meta">
                {errors.title && <span className="form-error">{errors.title}</span>}
                <span className="char-count">{form.title.length}/120</span>
              </div>
            </div>

            {/* Description */}
            <div className={`form-group ${errors.description ? 'has-error' : ''}`}>
              <label className="form-label">Description *</label>
              <textarea
                className="form-textarea"
                placeholder="Describe the issue in detail — what happened, when it started, what you've tried..."
                rows={6}
                value={form.description}
                onChange={(e) => set('description', e.target.value)}
              />
              {errors.description && <p className="form-error">{errors.description}</p>}
            </div>
          </div>

          {/* Right column */}
          <div className="form-right">

            {/* Priority */}
            <div className="form-group">
              <label className="form-label">Priority *</label>
              <div className="priority-list">
                {PRIORITIES.map(({ value, color, desc }) => (
                  <label
                    key={value}
                    className={`priority-option ${form.priority === value ? 'selected' : ''}`}
                    style={{ '--pri-color': color }}
                  >
                    <input
                      type="radio"
                      name="priority"
                      value={value}
                      checked={form.priority === value}
                      onChange={() => set('priority', value)}
                    />
                    <span className="priority-dot" />
                    <div>
                      <span className="priority-label">{value}</span>
                      <span className="priority-desc">{desc}</span>
                    </div>
                    {value === 'Critical' && <AlertTriangle size={14} className="critical-icon" />}
                  </label>
                ))}
              </div>
            </div>

            {/* Department */}
            <div className={`form-group ${errors.department ? 'has-error' : ''}`}>
              <label className="form-label">Department *</label>
              <div className="select-wrapper">
                <select
                  className="form-select"
                  value={form.department}
                  onChange={(e) => set('department', e.target.value)}
                >
                  <option value="">Select department…</option>
                  {DEPARTMENTS.map((d) => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
                <ChevronDown size={16} className="select-icon" />
              </div>
              {errors.department && <p className="form-error">{errors.department}</p>}
            </div>

            {/* Location */}
            <div className="form-group">
              <label className="form-label">Location / Room</label>
              <input
                className="form-input"
                type="text"
                placeholder="e.g. Ward 4, Room 12B"
                value={form.location}
                onChange={(e) => set('location', e.target.value)}
              />
            </div>

            {/* Contact phone */}
            <div className="form-group">
              <label className="form-label">Contact Phone</label>
              <input
                className="form-input"
                type="tel"
                placeholder="Extension or mobile number"
                value={form.contactPhone}
                onChange={(e) => set('contactPhone', e.target.value)}
              />
            </div>

            {/* Submit */}
            <button
              type="submit"
              className="btn-submit"
              disabled={submitting}
            >
              {submitting ? (
                <span className="spinner" />
              ) : (
                <>
                  <Send size={16} />
                  Submit Ticket
                </>
              )}
            </button>

            <p className="form-note">
              Our IT team typically responds within <strong>2 hours</strong> during business hours.
              Critical issues are prioritized immediately.
            </p>
          </div>
        </div>
      </form>
    </div>
  );
}
