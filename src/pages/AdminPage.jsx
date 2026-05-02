import { useEffect, useState } from 'react';
import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
} from 'recharts';
import {
  Users, Ticket, CheckCircle, Clock, TrendingUp,
  Award, AlertTriangle, RefreshCw, Shield,
} from 'lucide-react';
import api from '../services/api';
import Avatar from '../components/common/Avatar';
import toast from 'react-hot-toast';
import './AdminPage.css';

const PIE_COLORS = {
  Pending:     '#f59e0b',
  'In Progress': '#6366f1',
  Completed:   '#10b981',
  Cancelled:   '#6b7280',
};

const PRIORITY_COLORS = {
  Low:      '#10b981',
  Medium:   '#f59e0b',
  High:     '#f97316',
  Critical: '#ef4444',
};

function StatCard({ icon: Icon, label, value, sub, color }) {
  return (
    <div className="admin-stat-card" style={{ '--stat-color': color }}>
      <div className="stat-icon-wrap">
        <Icon size={20} />
      </div>
      <div className="stat-info">
        <p className="stat-label">{label}</p>
        <p className="stat-value">{value ?? '—'}</p>
        {sub && <p className="stat-sub">{sub}</p>}
      </div>
    </div>
  );
}

function CustomTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="chart-tooltip">
      <p className="chart-tooltip-label">{label}</p>
      {payload.map((p, i) => (
        <p key={i} style={{ color: p.color }}>
          {p.name}: <strong>{p.value}</strong>
        </p>
      ))}
    </div>
  );
}

export default function AdminPage() {
  const [analytics, setAnalytics] = useState(null);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [analyticsRes, usersRes] = await Promise.all([
        api.get('/users/analytics'),
        api.get('/users'),
      ]);
      // Backend returns { success, analytics: { overview, ... } }
      setAnalytics(analyticsRes.data.analytics || analyticsRes.data);
      // Backend returns { success, users } or array
      setUsers(usersRes.data.users || usersRes.data);
    } catch {
      toast.error('Failed to load analytics');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  const toggleActive = async (userId, currentStatus) => {
    try {
      await api.patch(`/users/${userId}/toggle-active`, { isActive: !currentStatus });
      toast.success('User status updated');
      fetchData();
    } catch {
      toast.error('Failed to update user');
    }
  };

  const updateRole = async (userId, newRole) => {
    try {
      await api.patch(`/users/${userId}/role`, { role: newRole });
      toast.success('Role updated');
      fetchData();
    } catch {
      toast.error('Failed to update role');
    }
  };

  if (loading) {
    return (
      <div className="admin-loading">
        <div className="admin-skeleton-grid">
          {[...Array(4)].map((_, i) => <div key={i} className="stat-skeleton" />)}
        </div>
        <div className="admin-skeleton-charts">
          <div className="chart-skeleton" />
          <div className="chart-skeleton" />
        </div>
      </div>
    );
  }

  const stats = analytics?.overview || {};
  // dailyStats comes as ticketsPerDay from backend
  const chartData = (analytics?.ticketsPerDay || []).map((d) => ({
    date: d.date?.slice(5) || d._id?.slice(5) || d.date,
    created: d.count || d.created || 0,
    resolved: d.resolved || 0,
  }));
  // statusDistribution not directly in analytics — derive from overview
  const statusDist = [
    { _id: 'Pending',     count: stats.pending     || 0 },
    { _id: 'In Progress', count: stats.inProgress  || 0 },
    { _id: 'Completed',   count: stats.completed   || 0 },
    { _id: 'Rejected',    count: stats.rejected    || 0 },
  ].filter((s) => s.count > 0);
  const priorityDist = (analytics?.priorityBreakdown || []).map((p) => ({
    _id: p.priority || p._id,
    count: p.count,
  }));
  const topStaff = (analytics?.topItStaff || []).map((s) => ({
    ...s,
    resolvedCount: s.stats?.totalTicketsResolved || 0,
    avgRating: s.stats?.avgRating || 0,
  }));

  return (
    <div className="admin-page">
      {/* Header */}
      <div className="page-header">
        <div>
          <h1 className="page-title">
            <Shield size={22} /> Admin Dashboard
          </h1>
          <p className="page-sub">Hospital IT Helpdesk — Performance Overview</p>
        </div>
        <button className="btn-refresh" onClick={fetchData}>
          <RefreshCw size={15} />
        </button>
      </div>

      {/* KPI cards */}
      <div className="admin-stats-grid">
        <StatCard icon={Ticket}       label="Total Tickets"  value={stats.total}      color="#6366f1" />
        <StatCard icon={Clock}        label="Open Tickets"   value={(stats.pending || 0) + (stats.inProgress || 0)} color="#f59e0b" />
        <StatCard icon={CheckCircle}  label="Resolved"       value={stats.completed}  sub={stats.total ? `${Math.round((stats.completed / stats.total) * 100)}% rate` : '0%'} color="#10b981" />
        <StatCard icon={AlertTriangle} label="Rejected"       value={stats.rejected}   color="#ef4444" />
        <StatCard icon={TrendingUp}   label="Avg Resolution" value={stats.avgResolutionMinutes ? `${Math.round(stats.avgResolutionMinutes / 60)}h ${stats.avgResolutionMinutes % 60}m` : '—'} color="#22d3ee" />
        <StatCard icon={Users}        label="Last 30 Days"   value={stats.last30Days}  color="#8b5cf6" />
      </div>

      {/* Charts row 1 */}
      <div className="charts-row">
        {/* Daily tickets line chart */}
        <div className="chart-card glass-card">
          <h3 className="chart-title">Ticket Volume — Last 14 Days</h3>
          <ResponsiveContainer width="100%" height={220}>
            <LineChart data={chartData} margin={{ top: 5, right: 20, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
              <XAxis dataKey="date" tick={{ fill: '#64748b', fontSize: 11 }} />
              <YAxis tick={{ fill: '#64748b', fontSize: 11 }} />
              <Tooltip content={<CustomTooltip />} />
              <Legend wrapperStyle={{ fontSize: '12px', color: '#94a3b8' }} />
              <Line type="monotone" dataKey="created"  stroke="#6366f1" strokeWidth={2} dot={false} name="Created" />
              <Line type="monotone" dataKey="resolved" stroke="#10b981" strokeWidth={2} dot={false} name="Resolved" />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Status pie */}
        <div className="chart-card glass-card">
          <h3 className="chart-title">Status Distribution</h3>
          {statusDist.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie
                  data={statusDist}
                  dataKey="count"
                  nameKey="_id"
                  cx="50%"
                  cy="50%"
                  outerRadius={80}
                  label={({ _id, percent }) =>
                    `${_id} ${(percent * 100).toFixed(0)}%`
                  }
                  labelLine={{ stroke: 'rgba(255,255,255,0.2)' }}
                >
                  {statusDist.map((entry) => (
                    <Cell
                      key={entry._id}
                      fill={PIE_COLORS[entry._id] || '#6b7280'}
                    />
                  ))}
                </Pie>
                <Tooltip formatter={(val, name) => [val, name]} contentStyle={{ background: '#1e1e2e', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', color: '#e2e8f0' }} />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="chart-empty">No data yet</div>
          )}
        </div>
      </div>

      {/* Charts row 2 */}
      <div className="charts-row">
        {/* Priority bar chart */}
        <div className="chart-card glass-card">
          <h3 className="chart-title">Tickets by Priority</h3>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={priorityDist} margin={{ top: 5, right: 20, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
              <XAxis dataKey="_id" tick={{ fill: '#64748b', fontSize: 11 }} />
              <YAxis tick={{ fill: '#64748b', fontSize: 11 }} />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey="count" name="Tickets" radius={[4, 4, 0, 0]}>
                {priorityDist.map((entry) => (
                  <Cell
                    key={entry._id}
                    fill={PRIORITY_COLORS[entry._id] || '#6366f1'}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Top IT staff */}
        <div className="chart-card glass-card">
          <h3 className="chart-title">
            <Award size={15} /> Top IT Staff
          </h3>
          {topStaff.length > 0 ? (
            <div className="top-staff-list">
              {topStaff.slice(0, 5).map((s, i) => (
                <div key={s._id} className="staff-rank-row">
                  <span className="rank-num">#{i + 1}</span>
                  <Avatar name={s.name} size="sm" role="it" />
                  <div className="staff-rank-info">
                    <span className="staff-name">{s.name}</span>
                    <span className="staff-stats">
                      {s.resolvedCount} resolved
                      {s.avgRating ? ` · ⭐ ${s.avgRating.toFixed(1)}` : ''}
                    </span>
                  </div>
                  <div className="staff-bar-wrap">
                    <div
                      className="staff-bar"
                      style={{ width: `${Math.min((s.resolvedCount / (topStaff[0]?.resolvedCount || 1)) * 100, 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="chart-empty">No resolved tickets yet</div>
          )}
        </div>
      </div>

      {/* User management table */}
      <div className="glass-card user-table-card">
        <div className="user-table-header">
          <h3 className="chart-title">
            <Users size={15} /> User Management
          </h3>
        </div>
        <div className="user-table-wrap">
          <table className="user-table">
            <thead>
              <tr>
                <th>User</th>
                <th>Email</th>
                <th>Department</th>
                <th>Role</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u._id}>
                  <td>
                    <div className="user-cell">
                      <Avatar name={u.name} size="sm" role={u.role} />
                      <span>{u.name}</span>
                    </div>
                  </td>
                  <td className="text-muted-cell">{u.email}</td>
                  <td className="text-muted-cell">{u.department || '—'}</td>
                  <td>
                    <select
                      className="role-select"
                      value={u.role}
                      onChange={(e) => updateRole(u._id, e.target.value)}
                    >
                      <option value="staff">Staff</option>
                      <option value="it">IT</option>
                      <option value="admin">Admin</option>
                    </select>
                  </td>
                  <td>
                    <span className={`user-status ${u.isActive ? 'active' : 'inactive'}`}>
                      {u.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td>
                    <button
                      className={`btn-toggle ${u.isActive ? 'deactivate' : 'activate'}`}
                      onClick={() => toggleActive(u._id, u.isActive)}
                    >
                      {u.isActive ? 'Deactivate' : 'Activate'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
