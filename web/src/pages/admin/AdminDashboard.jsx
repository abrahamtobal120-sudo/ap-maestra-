import { Link } from 'react-router-dom';
import { useFetch } from '../../hooks/useFetch';
import Icon from '../../components/Icon';
import { Spinner, StatusBadge } from '../../components/ui';

const fmtDate = (s) => (s ? new Date(s.replace(' ', 'T')).toLocaleString() : '—');

const DEP_BADGE = {
  success: 'badge-stable', failed: 'badge-maintenance', running: 'badge-beta',
  queued: 'badge-off', rolledback: 'badge-beta',
};

export default function AdminDashboard() {
  const { data, loading, error } = useFetch('/stats/dashboard');
  if (loading) return <Spinner />;
  if (error) return <div className="empty">No se pudo cargar el dashboard.</div>;

  const t = data.totals;
  const stats = [
    { l: 'Apps totales', v: t.apps, ico: 'apps' },
    { l: 'Apps activas', v: t.apps_active, ico: 'check' },
    { l: 'Aperturas', v: t.total_opens, ico: 'activity' },
    { l: 'Usuarios', v: t.users, ico: 'users' },
    { l: 'Deployments', v: t.deployments, ico: 'rocket' },
    { l: 'Errores abiertos', v: t.open_errors, ico: 'bug' },
  ];

  return (
    <div>
      <div className="page-head">
        <div><h1>Dashboard</h1><div className="muted">Resumen de Zentrix App Hub</div></div>
        <Link to="/admin/apps/new" className="btn btn-accent"><Icon name="plus" size={16} /> Nueva app</Link>
      </div>

      <div className="stat-grid mb">
        {stats.map((s) => (
          <div className="stat" key={s.l}>
            <div className="row between">
              <span className="l">{s.l}</span>
              <span style={{ color: 'var(--text-faint)' }}><Icon name={s.ico} size={18} /></span>
            </div>
            <div className="v">{s.v}</div>
          </div>
        ))}
      </div>

      <div className="grid-apps" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', alignItems: 'start' }}>
        <div className="card card-pad">
          <div className="section-head"><h3>Apps más usadas</h3><Link className="faint" to="/admin/apps" style={{ fontSize: 13 }}>Ver todas</Link></div>
          {data.top_apps.length === 0 ? <div className="muted">Sin datos aún.</div> : data.top_apps.map((a) => (
            <div key={a.id} className="row between" style={{ padding: '9px 0', borderBottom: '1px solid var(--border)' }}>
              <div className="row" style={{ gap: 10 }}>
                <div className="app-icon app-icon-sm" style={{ fontSize: 14 }}>{(a.name || '?')[0]}</div>
                <div><div style={{ fontWeight: 600, fontSize: 14 }}>{a.name}</div><div className="faint" style={{ fontSize: 12 }}>{a.category}</div></div>
              </div>
              <strong>{a.open_count}</strong>
            </div>
          ))}
        </div>

        <div className="card card-pad">
          <div className="section-head"><h3>Deployments recientes</h3><Link className="faint" to="/admin/deployments" style={{ fontSize: 13 }}>Ver todos</Link></div>
          {data.recent_deployments.length === 0 ? <div className="muted">Sin deployments aún.</div> : data.recent_deployments.map((d) => (
            <div key={d.id} className="row between" style={{ padding: '9px 0', borderBottom: '1px solid var(--border)' }}>
              <div><div style={{ fontWeight: 600, fontSize: 14 }}>{d.app_name || '—'}</div><div className="faint" style={{ fontSize: 12 }}>v{d.version_number} · {fmtDate(d.created_at)}</div></div>
              <span className={`badge ${DEP_BADGE[d.status] || 'badge-off'}`}>{d.status}</span>
            </div>
          ))}
        </div>

        <div className="card card-pad">
          <div className="section-head"><h3>Últimos reportes</h3><Link className="faint" to="/admin/errors" style={{ fontSize: 13 }}>Ver todos</Link></div>
          {data.recent_errors.length === 0 ? <div className="muted">Sin reportes. 🎉</div> : data.recent_errors.map((e) => (
            <div key={e.id} style={{ padding: '9px 0', borderBottom: '1px solid var(--border)' }}>
              <div className="row between"><strong style={{ fontSize: 14 }}>{e.app_name || 'General'}</strong><StatusBadge status={e.status === 'resolved' ? 'stable' : 'beta'} /></div>
              <div className="muted" style={{ fontSize: 13, marginTop: 2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{e.message}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
