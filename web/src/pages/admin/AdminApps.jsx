import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../../api/client';
import { useFetch } from '../../hooks/useFetch';
import Icon from '../../components/Icon';
import AppIcon from '../../components/AppIcon';
import { Spinner, StatusBadge, EmptyState, Modal } from '../../components/ui';
import { useToast } from '../../context/ToastContext';

export default function AdminApps() {
  const { data, loading, reload } = useFetch('/apps');
  const toast = useToast();
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  const [confirm, setConfirm] = useState(null);
  const [busyId, setBusyId] = useState(null);

  if (loading) return <Spinner />;
  const apps = (data?.apps || []).filter((a) => `${a.name} ${a.category}`.toLowerCase().includes(q.toLowerCase()));

  const toggleActive = async (app) => {
    try { await api.put(`/apps/${app.id}`, { active: !app.active }); reload(); }
    catch (e) { toast.error(e.message); }
  };

  const deploy = async (app) => {
    setBusyId(app.id);
    try {
      await api.post(`/apps/${app.id}/deploy`);
      toast.success(`Deploy iniciado para ${app.name}`);
      navigate('/admin/deployments');
    } catch (e) { toast.error(e.message); }
    finally { setBusyId(null); }
  };

  const remove = async () => {
    try { await api.del(`/apps/${confirm.id}`); toast.success('App eliminada'); setConfirm(null); reload(); }
    catch (e) { toast.error(e.message); }
  };

  return (
    <div>
      <div className="page-head">
        <h1>Apps</h1>
        <div className="row gap-sm wrap">
          <div className="search-bar" style={{ maxWidth: 240 }}>
            <Icon name="search" size={17} className="faint" />
            <input placeholder="Buscar app..." value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          <Link to="/admin/apps/new" className="btn btn-accent"><Icon name="plus" size={16} /> Nueva app</Link>
        </div>
      </div>

      {apps.length === 0 ? (
        <EmptyState icon="✦" title="Sin apps" hint="Crea tu primera app conectándola desde un repositorio Git."
          action={<Link to="/admin/apps/new" className="btn btn-primary">Conectar app desde Git</Link>} />
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>App</th><th>Categoría</th><th>Estado</th><th>Aperturas</th><th>URL</th><th style={{ textAlign: 'right' }}>Acciones</th></tr></thead>
            <tbody>
              {apps.map((app) => (
                <tr key={app.id}>
                  <td>
                    <div className="row" style={{ gap: 11 }}>
                      <AppIcon app={app} size="sm" />
                      <div>
                        <div style={{ fontWeight: 600 }}>{app.name} {app.featured ? '★' : ''}</div>
                        <div className="faint" style={{ fontSize: 12 }}>{app.slug}</div>
                      </div>
                    </div>
                  </td>
                  <td className="muted">{app.category}</td>
                  <td><StatusBadge status={app.status} active={app.active} /></td>
                  <td><strong>{app.open_count}</strong></td>
                  <td>{app.app_url
                    ? <a className="faint" href={`/apps/${app.slug}/`} target="_blank" rel="noreferrer" style={{ fontSize: 12 }}>/apps/{app.slug}/ <Icon name="link" size={12} /></a>
                    : <span className="faint" style={{ fontSize: 12 }}>sin publicar</span>}
                  </td>
                  <td>
                    <div className="row gap-sm" style={{ justifyContent: 'flex-end' }}>
                      <button className="btn btn-icon btn-ghost btn-sm" title={app.active ? 'Desactivar' : 'Activar'} onClick={() => toggleActive(app)}>
                        <Icon name={app.active ? 'check' : 'x'} size={15} />
                      </button>
                      <button className="btn btn-sm btn-ghost" title="Desplegar" onClick={() => deploy(app)} disabled={busyId === app.id}>
                        {busyId === app.id ? <span className="spinner" style={{ width: 14, height: 14 }} /> : <Icon name="rocket" size={15} />}
                      </button>
                      <Link className="btn btn-icon btn-ghost btn-sm" title="Editar" to={`/admin/apps/${app.id}`}><Icon name="edit" size={15} /></Link>
                      <button className="btn btn-icon btn-ghost btn-sm" title="Eliminar" onClick={() => setConfirm(app)}><Icon name="trash" size={15} /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {confirm && (
        <Modal title="Eliminar app" onClose={() => setConfirm(null)}
          footer={<>
            <button className="btn btn-ghost" onClick={() => setConfirm(null)}>Cancelar</button>
            <button className="btn btn-danger" onClick={remove}>Eliminar definitivamente</button>
          </>}>
          <p>¿Seguro que quieres eliminar <strong>{confirm.name}</strong>? Se borrarán sus deployments y versiones. Esta acción no se puede deshacer.</p>
        </Modal>
      )}
    </div>
  );
}
