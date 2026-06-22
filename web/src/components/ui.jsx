import { useEffect } from 'react';
import Icon from './Icon';

export function Spinner({ label }) {
  return (
    <div className="center" style={{ padding: 40, flexDirection: 'column', gap: 12 }}>
      <div className="spinner" />
      {label && <div className="faint" style={{ fontSize: 13 }}>{label}</div>}
    </div>
  );
}

export function EmptyState({ icon = '✦', title, hint, action }) {
  return (
    <div className="empty">
      <div className="em-ico">{icon}</div>
      <h3 style={{ marginBottom: 6 }}>{title}</h3>
      {hint && <p className="muted" style={{ maxWidth: 380, margin: '0 auto 16px' }}>{hint}</p>}
      {action}
    </div>
  );
}

const STATUS = {
  stable: { cls: 'badge-stable', label: 'Estable' },
  beta: { cls: 'badge-beta', label: 'Beta' },
  maintenance: { cls: 'badge-maintenance', label: 'Mantenimiento' },
};
export function StatusBadge({ status, active }) {
  if (active === false) return <span className="badge badge-off">Inactiva</span>;
  const s = STATUS[status] || STATUS.stable;
  return <span className={`badge ${s.cls}`}>{s.label}</span>;
}

export function Toggle({ on, onChange }) {
  return <div className={`toggle-switch ${on ? 'on' : ''}`} onClick={() => onChange(!on)} role="switch" aria-checked={on} />;
}

export function Modal({ title, onClose, children, footer, wide }) {
  useEffect(() => {
    const h = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [onClose]);
  return (
    <div className="modal-back" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" style={wide ? { width: 'min(820px, 100%)' } : undefined}>
        <div className="modal-head">
          <h2>{title}</h2>
          <button className="btn btn-icon btn-ghost" onClick={onClose}><Icon name="x" /></button>
        </div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-foot">{footer}</div>}
      </div>
    </div>
  );
}

export function Field({ label, hint, children }) {
  return (
    <div className="field">
      {label && <label>{label}</label>}
      {children}
      {hint && <div className="hint">{hint}</div>}
    </div>
  );
}

export function Avatar({ user, size = 38 }) {
  const initial = (user?.display_name || user?.name || '?').trim()[0]?.toUpperCase() || '?';
  return (
    <div style={{
      width: size, height: size, borderRadius: '50%', flex: 'none',
      background: user?.avatar_url ? `url(${user.avatar_url}) center/cover` : 'linear-gradient(135deg,#1E5BFF,#0A1F44)',
      display: 'grid', placeItems: 'center', color: '#fff', fontWeight: 700, fontSize: size * 0.4,
    }}>
      {!user?.avatar_url && initial}
    </div>
  );
}
