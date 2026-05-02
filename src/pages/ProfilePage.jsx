import { useState } from 'react';
import { User, Mail, Phone, Building, Lock, Save, Camera, Shield, Award } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import Avatar from '../components/common/Avatar';
import toast from 'react-hot-toast';
import './ProfilePage.css';

const DEPARTMENTS = [
  'ICU', 'Emergency', 'Radiology', 'Cardiology', 'Pathology',
  'Pharmacy', 'Administration', 'Reception', 'Operation Theatre',
  'Outpatient', 'Inpatient', 'Billing', 'HR', 'IT', 'Other',
];

const ROLE_LABELS = {
  staff: { label: 'Hospital Staff', color: '#6366f1', icon: User },
  it:    { label: 'IT Support',     color: '#10b981', icon: Shield },
  admin: { label: 'Administrator',  color: '#f59e0b', icon: Award },
};

export default function ProfilePage() {
  const { user, updateUser } = useAuth();
  const [activeTab, setActiveTab] = useState('profile');

  const [profileForm, setProfileForm] = useState({
    name:       user?.name       || '',
    phone:      user?.phone      || '',
    department: user?.department || '',
  });
  const [profileSaving, setProfileSaving] = useState(false);

  const [pwForm, setPwForm] = useState({
    currentPassword: '',
    newPassword:     '',
    confirmPassword: '',
  });
  const [pwSaving, setPwSaving] = useState(false);
  const [showPw, setShowPw]     = useState({ curr: false, new: false, conf: false });

  const handleProfileSave = async (e) => {
    e.preventDefault();
    if (!profileForm.name.trim()) return toast.error('Name is required');
    setProfileSaving(true);
    try {
      const { data } = await api.put('/auth/me', profileForm);
      updateUser(data.user || data);
      toast.success('Profile updated!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Update failed');
    } finally {
      setProfileSaving(false);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    if (pwForm.newPassword !== pwForm.confirmPassword)
      return toast.error('New passwords do not match');
    if (pwForm.newPassword.length < 8)
      return toast.error('Password must be at least 8 characters');
    setPwSaving(true);
    try {
      await api.put('/auth/change-password', {
        currentPassword: pwForm.currentPassword,
        newPassword:     pwForm.newPassword,
      });
      toast.success('Password changed successfully!');
      setPwForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Password change failed');
    } finally {
      setPwSaving(false);
    }
  };

  const roleInfo = ROLE_LABELS[user?.role] || ROLE_LABELS.staff;
  const RoleIcon = roleInfo.icon;

  return (
    <div className="profile-page">
      {/* Header */}
      <div className="profile-hero glass-card">
        <div className="profile-avatar-wrap">
          <Avatar name={user?.name} size="xl" role={user?.role} />
          <button className="avatar-edit-btn" title="Change avatar (coming soon)">
            <Camera size={14} />
          </button>
        </div>
        <div className="profile-hero-info">
          <h1 className="profile-name">{user?.name}</h1>
          <p className="profile-email-display">{user?.email}</p>
          <div className="profile-role-chip" style={{ '--role-color': roleInfo.color }}>
            <RoleIcon size={12} />
            {roleInfo.label}
          </div>
        </div>
        <div className="profile-stats">
          <div className="profile-stat">
            <span className="profile-stat-val">{user?.stats?.totalTicketsRaised ?? '—'}</span>
            <span className="profile-stat-label">Tickets Raised</span>
          </div>
          {user?.role === 'it' && (
            <>
              <div className="profile-stat-divider" />
              <div className="profile-stat">
                <span className="profile-stat-val">{user?.stats?.totalTicketsResolved ?? '—'}</span>
                <span className="profile-stat-label">Resolved</span>
              </div>
              <div className="profile-stat-divider" />
              <div className="profile-stat">
                <span className="profile-stat-val">
                  {user?.stats?.avgRating ? `⭐ ${Number(user.stats.avgRating).toFixed(1)}` : '—'}
                </span>
                <span className="profile-stat-label">Avg Rating</span>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="profile-tabs">
        {['profile', 'security'].map((t) => (
          <button
            key={t}
            className={`profile-tab ${activeTab === t ? 'active' : ''}`}
            onClick={() => setActiveTab(t)}
          >
            {t === 'profile' ? <User size={15} /> : <Lock size={15} />}
            {t === 'profile' ? 'Edit Profile' : 'Change Password'}
          </button>
        ))}
      </div>

      {/* Profile tab */}
      {activeTab === 'profile' && (
        <form className="profile-form glass-card" onSubmit={handleProfileSave}>
          <h2 className="form-section-title">Personal Information</h2>

          <div className="profile-form-grid">
            <div className="form-group">
              <label className="form-label">
                <User size={13} /> Full Name
              </label>
              <input
                className="form-input"
                type="text"
                value={profileForm.name}
                onChange={(e) => setProfileForm((f) => ({ ...f, name: e.target.value }))}
                placeholder="Your full name"
              />
            </div>

            <div className="form-group">
              <label className="form-label">
                <Mail size={13} /> Email Address
              </label>
              <input
                className="form-input form-input--disabled"
                type="email"
                value={user?.email}
                disabled
              />
              <p className="form-hint">Email cannot be changed</p>
            </div>

            <div className="form-group">
              <label className="form-label">
                <Phone size={13} /> Phone / Extension
              </label>
              <input
                className="form-input"
                type="tel"
                value={profileForm.phone}
                onChange={(e) => setProfileForm((f) => ({ ...f, phone: e.target.value }))}
                placeholder="Mobile or internal extension"
              />
            </div>

            <div className="form-group">
              <label className="form-label">
                <Building size={13} /> Department
              </label>
              <div className="select-wrapper">
                <select
                  className="form-select"
                  value={profileForm.department}
                  onChange={(e) => setProfileForm((f) => ({ ...f, department: e.target.value }))}
                >
                  <option value="">Select department…</option>
                  {DEPARTMENTS.map((d) => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Role</label>
            <div
              className="role-display"
              style={{ '--role-color': roleInfo.color }}
            >
              <RoleIcon size={16} />
              <span>{roleInfo.label}</span>
              <span className="role-display-note">Contact admin to change your role</span>
            </div>
          </div>

          <div className="form-actions">
            <button type="submit" className="btn-save" disabled={profileSaving}>
              {profileSaving ? <span className="spinner" /> : <Save size={16} />}
              {profileSaving ? 'Saving…' : 'Save Changes'}
            </button>
          </div>
        </form>
      )}

      {/* Security tab */}
      {activeTab === 'security' && (
        <form className="profile-form glass-card" onSubmit={handlePasswordChange}>
          <h2 className="form-section-title">Change Password</h2>
          <p className="form-desc">
            Use a strong password of at least 8 characters with letters, numbers, and symbols.
          </p>

          {[
            { key: 'currentPassword', label: 'Current Password', show: showPw.curr, toggle: () => setShowPw((s) => ({ ...s, curr: !s.curr })) },
            { key: 'newPassword',     label: 'New Password',     show: showPw.new,  toggle: () => setShowPw((s) => ({ ...s, new: !s.new })) },
            { key: 'confirmPassword', label: 'Confirm New Password', show: showPw.conf, toggle: () => setShowPw((s) => ({ ...s, conf: !s.conf })) },
          ].map(({ key, label, show, toggle }) => (
            <div key={key} className="form-group">
              <label className="form-label">
                <Lock size={13} /> {label}
              </label>
              <div className="password-input-wrap">
                <input
                  className="form-input"
                  type={show ? 'text' : 'password'}
                  value={pwForm[key]}
                  onChange={(e) => setPwForm((f) => ({ ...f, [key]: e.target.value }))}
                  placeholder={`Enter ${label.toLowerCase()}`}
                  autoComplete="new-password"
                />
                <button type="button" className="pw-toggle" onClick={toggle}>
                  {show ? '🙈' : '👁️'}
                </button>
              </div>
              {key === 'newPassword' && pwForm.newPassword && (
                <div className="password-strength">
                  <div
                    className="strength-bar"
                    style={{
                      width: pwForm.newPassword.length >= 12 ? '100%'
                           : pwForm.newPassword.length >= 8 ? '66%'
                           : '33%',
                      background: pwForm.newPassword.length >= 12 ? '#10b981'
                                : pwForm.newPassword.length >= 8 ? '#f59e0b'
                                : '#ef4444',
                    }}
                  />
                  <span>{
                    pwForm.newPassword.length >= 12 ? 'Strong'
                  : pwForm.newPassword.length >= 8  ? 'Good'
                  : 'Weak'
                  }</span>
                </div>
              )}
            </div>
          ))}

          <div className="form-actions">
            <button
              type="submit"
              className="btn-save"
              disabled={pwSaving || !pwForm.currentPassword || !pwForm.newPassword}
            >
              {pwSaving ? <span className="spinner" /> : <Lock size={16} />}
              {pwSaving ? 'Updating…' : 'Update Password'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
