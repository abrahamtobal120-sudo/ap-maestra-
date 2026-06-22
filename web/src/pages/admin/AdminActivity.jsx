import { useFetch } from '../../hooks/useFetch';
import Icon from '../../components/Icon';
import { Spinner, EmptyState } from '../../components/ui';

const ACTION = {
  login: { l: 'Inició sesión', i: 'logout' },
  change_pin: { l: 'Cambió su PIN', i: 'shield' },
  open_app: { l: 'Abrió app', i: 'grid' },
  report_error: { l: 'Reportó problema', i: 'flag' },
  deploy: { l: 'Despliegue', i: 'rocket' },
  rollback: { l: 'Rollback', i: 'reload' },
  create_app: { l: 'Creó app', i: 'plus' },
  update_app: { l: 'Editó app', i: 'edit' },
  delete_app: { l: 'Eliminó app', i: 'trash' },
  create_user: { l: 'Creó usuario', i: 'users' },
  update_user: { l: 'Editó usuario', i: 'edit' },
  user_status: { l: 'Cambió estado de usuario', i: 'shield' },
  reset_pin: { l: 'Restableció PIN', i: 'shield' },
  delete_user: { l: 'Eliminó usuario', i: 'trash' },
};
const fmt = (s) => (s ? new Date(s.replace(' ', 'T')).toLocaleString() : '—');

export default function AdminActivity() {
  const { data, loading, reload } = useFetch('/stats/activity');
  if (loading) return <Spinner />;
  const activity = data?.activity || [];

  return (
    <div>
      <div className="page-head">
        <div><h1>Registro de actividad</h1><div className="muted">Auditoría de seguridad: accesos, aperturas y cambios</div></div>
        <button className="btn btn-ghost" onClick={reload}><Icon name="reload" size={16} /> Actualizar</button>
      </div>

      {activity.length === 0 ? <EmptyState icon="📋" title="Sin actividad" /> : (
        <div className="card" style={{ overflow: 'hidden' }}>
          {activity.map((a, i) => {
            const meta = ACTION[a.action] || { l: a.action, i: 'activity' };
            return (
              <div key={a.id} className="row" style={{ gap: 14, padding: '13px 18px', borderBottom: i < activity.length - 1 ? '1px solid var(--border)' : 'none' }}>
                <div className="app-icon app-icon-sm" style={{ background: 'var(--surface-2)', color: 'var(--text-dim)' }}><Icon name={meta.i} size={16} /></div>
                <div className="grow" style={{ minWidth: 0 }}>
                  <div style={{ fontSize: 14 }}><strong>{a.user_name || 'Sistema'}</strong> · {meta.l}{a.app_name ? <span className="muted"> — {a.app_name}</span> : ''}</div>
                  <div className="faint" style={{ fontSize: 12 }}>{fmt(a.created_at)}{a.ip ? ` · ${a.ip}` : ''}</div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
