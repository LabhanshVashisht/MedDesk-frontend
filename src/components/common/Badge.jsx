const STATUS_MAP = {
  Pending:      { cls: 'badge-pending',   dot: '#d97706', label: 'Pending' },
  'In Progress':{ cls: 'badge-progress', dot: '#0891b2', label: 'In Progress' },
  Completed:    { cls: 'badge-completed', dot: '#16a34a', label: 'Completed' },
  Rejected:     { cls: 'badge-high',      dot: '#dc2626', label: 'Rejected' },
};

const PRIORITY_MAP = {
  Low:      { cls: 'badge-low',      label: 'Low' },
  Medium:   { cls: 'badge-medium',   label: 'Medium' },
  High:     { cls: 'badge-high',     label: 'High' },
  Critical: { cls: 'badge-critical', label: 'Critical' },
};

export function StatusBadge({ status }) {
  const cfg = STATUS_MAP[status] || STATUS_MAP['Pending'];
  return (
    <span className={`badge ${cfg.cls}`}>
      <span style={{
        width: 6, height: 6, borderRadius: '50%',
        background: cfg.dot, display: 'inline-block', flexShrink: 0,
      }} />
      {cfg.label}
    </span>
  );
}

export function PriorityBadge({ priority }) {
  const cfg = PRIORITY_MAP[priority] || PRIORITY_MAP['Medium'];
  return <span className={`badge ${cfg.cls}`}>{cfg.label}</span>;
}
