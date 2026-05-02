import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Cpu, ArrowRight, Mail, Lock, User, Building, Phone } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import './AuthPage.css';

const DEPARTMENTS = [
  'Administration', 'Cardiology', 'Neurology', 'Oncology',
  'Radiology', 'Emergency', 'ICU', 'Pharmacy',
  'Laboratory', 'IT Department', 'HR', 'Finance', 'Other',
];

export default function SignupPage() {
  const { signup } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '', email: '', password: '',
    role: 'staff', department: '', phone: '',
  });
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleChange = (e) =>
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.password.length < 6) {
      return toast.error('Password must be at least 6 characters');
    }
    setLoading(true);
    try {
      await signup(form);
      toast.success('Account created! Welcome to MedDesk 🎉');
      navigate('/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Signup failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-bg">
        <div className="auth-orb auth-orb-1" />
        <div className="auth-orb auth-orb-2" />
        <div className="auth-orb auth-orb-3" />
        <div className="auth-grid" />
      </div>

      <div className="auth-container auth-container--wide animate-fade-up">
        <div className="auth-logo">
          <div className="auth-logo-icon"><Cpu size={28} /></div>
          <div>
            <h1 className="auth-logo-title">MedDesk</h1>
            <p className="auth-logo-sub">Hospital IT Helpdesk</p>
          </div>
        </div>

        <div className="auth-card">
          <div className="auth-card-header">
            <h2 className="auth-card-title">Create your account</h2>
            <p className="auth-card-desc">Join the MedDesk IT support platform</p>
          </div>

          <form className="auth-form auth-form--grid" onSubmit={handleSubmit} noValidate>
            {/* Name */}
            <div className="form-group">
              <label className="form-label" htmlFor="signup-name">Full Name</label>
              <div className="auth-input-wrap">
                <User size={15} className="auth-input-icon" />
                <input
                  id="signup-name" name="name" type="text"
                  className="form-input auth-input"
                  placeholder="Dr. Jane Smith"
                  value={form.name} onChange={handleChange} required
                />
              </div>
            </div>

            {/* Email */}
            <div className="form-group">
              <label className="form-label" htmlFor="signup-email">Email Address</label>
              <div className="auth-input-wrap">
                <Mail size={15} className="auth-input-icon" />
                <input
                  id="signup-email" name="email" type="email"
                  className="form-input auth-input"
                  placeholder="you@hospital.com"
                  value={form.email} onChange={handleChange}
                  autoComplete="email" required
                />
              </div>
            </div>

            {/* Password */}
            <div className="form-group">
              <label className="form-label" htmlFor="signup-password">Password</label>
              <div className="auth-input-wrap">
                <Lock size={15} className="auth-input-icon" />
                <input
                  id="signup-password" name="password"
                  type={showPw ? 'text' : 'password'}
                  className="form-input auth-input"
                  placeholder="Min. 6 characters"
                  value={form.password} onChange={handleChange}
                  autoComplete="new-password" required
                />
                <button
                  type="button" className="auth-pw-toggle"
                  onClick={() => setShowPw((v) => !v)}
                >
                  {showPw ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>

            {/* Role */}
            <div className="form-group">
              <label className="form-label" htmlFor="signup-role">I am a…</label>
              <select
                id="signup-role" name="role"
                className="form-select"
                value={form.role} onChange={handleChange}
              >
                <option value="staff">Hospital Staff</option>
                <option value="it">IT Staff</option>
              </select>
            </div>

            {/* Department */}
            <div className="form-group">
              <label className="form-label" htmlFor="signup-dept">Department</label>
              <div className="auth-input-wrap">
                <Building size={15} className="auth-input-icon" />
                <select
                  id="signup-dept" name="department"
                  className="form-select auth-input"
                  value={form.department} onChange={handleChange}
                  style={{ paddingLeft: '2.25rem' }}
                >
                  <option value="">Select department</option>
                  {DEPARTMENTS.map((d) => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Phone */}
            <div className="form-group">
              <label className="form-label" htmlFor="signup-phone">Phone (optional)</label>
              <div className="auth-input-wrap">
                <Phone size={15} className="auth-input-icon" />
                <input
                  id="signup-phone" name="phone" type="tel"
                  className="form-input auth-input"
                  placeholder="+91 98765 43210"
                  value={form.phone} onChange={handleChange}
                />
              </div>
            </div>

            {/* Role info banner */}
            <div className="auth-role-info">
              {form.role === 'staff' ? (
                <p>🏥 As <strong>Hospital Staff</strong>, you can raise and track IT tickets.</p>
              ) : (
                <p>🔧 As <strong>IT Staff</strong>, you can resolve tickets and upload proof.</p>
              )}
            </div>

            <button
              id="signup-submit-btn"
              type="submit"
              className="btn btn-primary btn-lg auth-submit-btn"
              disabled={loading}
            >
              {loading ? (
                <><span className="spinner" /> Creating account…</>
              ) : (
                <>Create Account <ArrowRight size={16} /></>
              )}
            </button>
          </form>

          <p className="auth-footer">
            Already have an account?{' '}
            <Link to="/login" className="auth-link">Sign in</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
