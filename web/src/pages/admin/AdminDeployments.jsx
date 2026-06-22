import { useState } from 'react';
import { useFetch } from '../../hooks/useFetch';
import api from '../../api/client';
import Icon from '../../components/Icon';
import { Spinner, EmptyState, Modal } from '../../components/ui';

const DEP_BADGE = { success: 'badge-stable', failed: 'badge-maintenance', running: 'badge-beta', queued: 'badge-off', rolledback: 'badge-beta' };
const fmt = (s) => (s ? new Date(s.replace(' ', 'T')).toLocaleString() : '—');

export default function AdminDeployments() {
  const { data, loading, reload } = useFetch('/deployments');
  const [logs, setLogs] = useState(null);

  if (loading) return <Spinner />;
  const deployments = data?.deployments || [];

  const openLogs = async (id) => {
    try { const { deployment } = await api.get(`/deployments/${id}`); setLogs(deployment); } catch { /* noop */ }
  };

  return (
    <div>
      <div className="page-head">
        <div><h1>Deployments</h1><div className="muted">Historial de builds de todas las apps</div></div>
        <button className="btn btn-ghost" onClick={reload}><Icon name="reload" size={16} /> Actualizar</button>
      </div>

      {deployments.length === 0 ? <EmptyState icon="🚀" title="Sin deployments" hint="Despliega una app desde su ficha para ver el historial aquí." /> : (
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>App</th><th>Versión</th><th>Estado</th><th>Inicio</th><th>Fin</th><th style={{ textAlign: 'right' }}>Logs</th></tr></thead>
            <tbody>
              {deployments.map((d) => (
                <tr key={d.id}>
                  <td><strong>{d.app_name || '—'}</strong><div className="faint" style={{ fontSize: 12 }}>{d.branch}</div></td>
                  <td>v{d.version_number ?? '—'}</td>
                  <td><span className={`badge ${DEP_BADGE[d.status] || 'badge-off'}`}>{d.status}</span></td>
                  <td className="faint" style={{ fontSize: 13 }}>{fmt(d.started_at)}</td>
                  <td className="faint" style={{ fontSize: 13 }}>{fmt(d.finished_at)}</td>
                  <td style={{ textAlign: 'right' }}><button className="btn btn-ghost btn-sm" onClick={() => openLogs(d.id)}><Icon name="terminal" size={14} /> Ver</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {logs && (
        <Modal wide title={`Logs · ${logs.app_name} v${logs.version_number}`} onClose={() => setLogs(null)}>
          <div className="row between mb"><span className={`badge ${DEP_BADGE[logs.status]}`}>{logs.status}</span><span className="faint" style={{ fontSize: 13 }}>{fmt(logs.finished_at || logs.started_at)}</span></div>
          <pre style={{ background: '#06101f', color: '#b9c7e0', padding: 16, borderRadius: 12, fontSize: 12.5, lineHeight: 1.6, maxHeight: '60vh', overflow: 'auto', whiteSpace: 'pre-wrap', wordBreak: 'break-word', fontFamily: "ui-monospace, 'SF Mono', Menlo, monospace" }}>{logs.logs || 'Sin salida.'}</pre>
        </Modal>
      )}
    </div>
  );
}
