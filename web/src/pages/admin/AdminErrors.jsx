import { useFetch } from '../../hooks/useFetch';
import api from '../../api/client';
import Icon from '../../components/Icon';
import { Spinner, EmptyState } from '../../components/ui';
import { useToast } from '../../context/ToastContext';

const STATUS = { open: { l: 'Abierto', c: 'badge-maintenance' }, in_progress: { l: 'En proceso', c: 'badge-beta' }, resolved: { l: 'Resuelto', c: 'badge-stable' } };
const fmt = (s) => (s ? new Date(s.replace(' ', 'T')).toLocaleString() : '—');

export default function AdminErrors() {
  const { data, loading, reload } = useFetch('/error-reports');
  const toast = useToast();
  if (loading) return <Spinner />;
  const reports = data?.reports || [];

  const setStatus = async (id, status) => {
    try { await api.patch(`/error-reports/${id}`, { status }); reload(); }
    catch (e) { toast.error(e.message); }
  };

  return (
    <div>
      <div className="page-head"><div><h1>Reportes de error</h1><div className="muted">Problemas reportados por los usuarios</div></div></div>

      {reports.length === 0 ? <EmptyState icon="🐞" title="Sin reportes" hint="Cuando un usuario reporte un problema desde una app, aparecerá aquí." /> : (
        <div style={{ display: 'grid', gap: 12 }}>
          {reports.map((r) => {
            const st = STATUS[r.status] || STATUS.open;
            return (
              <div key={r.id} className="card card-pad">
                <div className="row between wrap" style={{ gap: 10 }}>
                  <div className="row gap-sm"><span className={`badge ${st.c}`}>{st.l}</span>
                    <strong>{r.app_name || 'General'}</strong>
                    <span className="faint" style={{ fontSize: 12 }}>· {r.user_name || 'Anónimo'} ({r.user_email || '—'})</span>
                  </div>
                  <span className="faint" style={{ fontSize: 12 }}>{fmt(r.created_at)}</span>
                </div>
                <p style={{ marginTop: 10, lineHeight: 1.6 }}>{r.message}</p>
                {r.screenshot_url && <a href={r.screenshot_url} target="_blank" rel="noreferrer" className="faint" style={{ fontSize: 13 }}><Icon name="link" size={13} /> Ver captura</a>}
                <div className="row gap-sm mt">
                  {r.status !== 'in_progress' && <button className="btn btn-ghost btn-sm" onClick={() => setStatus(r.id, 'in_progress')}>Marcar en proceso</button>}
                  {r.status !== 'resolved' && <button className="btn btn-primary btn-sm" onClick={() => setStatus(r.id, 'resolved')}><Icon name="check" size={14} /> Resolver</button>}
                  {r.status === 'resolved' && <button className="btn btn-ghost btn-sm" onClick={() => setStatus(r.id, 'open')}>Reabrir</button>}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
