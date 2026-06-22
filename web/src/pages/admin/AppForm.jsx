import { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import api from '../../api/client';
import Icon from '../../components/Icon';
import AppIcon from '../../components/AppIcon';
import { Field, Spinner, Toggle, StatusBadge } from '../../components/ui';
import { useToast } from '../../context/ToastContext';

const CATEGORIES = ['General', 'Productividad', 'Herramientas', 'Negocio', 'Utilidades', 'Finanzas', 'Recursos Humanos', 'Operaciones', 'Ejemplos'];
const EMPTY = {
  name: '', description: '', icon_url: '', repo_url: '', branch: 'main',
  install_command: 'npm install', build_command: 'npm run build', output_folder: 'dist',
  category: 'General', status: 'stable', active: true, featured: false, sort_order: 0, allowed_users: [],
};

export default function AppForm() {
  const { id } = useParams();
  const isEdit = !!id;
  const navigate = useNavigate();
  const toast = useToast();

  const [form, setForm] = useState(EMPTY);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [app, setApp] = useState(null);

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  useEffect(() => {
    (async () => {
      try {
        const { users } = await api.get('/users');
        setUsers(users);
      } catch { /* admin sin usuarios */ }
      if (isEdit) {
        try {
          const { app } = await api.get(`/apps/${id}`);
          setApp(app);
          setForm({ ...EMPTY, ...app, allowed_users: app.allowed_users || [] });
        } catch (e) { toast.error('No se pudo cargar la app'); }
        finally { setLoading(false); }
      }
    })();
  }, [id]); // eslint-disable-line

  const uploadIcon = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData(); fd.append('icon', file);
    try { const { url } = await api.upload('/apps/upload/icon', fd); set('icon_url', url); toast.success('Icono subido'); }
    catch (err) { toast.error(err.message); }
  };

  const save = async () => {
    if (!form.name.trim()) return toast.error('El nombre es obligatorio');
    setSaving(true);
    try {
      if (isEdit) {
        await api.put(`/apps/${id}`, form);
        toast.success('App actualizada');
      } else {
        const { app } = await api.post('/apps', form);
        toast.success('App creada');
        navigate(`/admin/apps/${app.id}`, { replace: true });
      }
    } catch (e) { toast.error(e.message); }
    finally { setSaving(false); }
  };

  if (loading) return <Spinner />;

  return (
    <div style={{ maxWidth: 860 }}>
      <div className="page-head">
        <div className="row" style={{ gap: 12 }}>
          <Link to="/admin/apps" className="btn btn-icon btn-ghost"><Icon name="back" size={18} /></Link>
          <div>
            <h1>{isEdit ? form.name || 'Editar app' : 'Conectar nueva app'}</h1>
            <div className="muted">{isEdit ? 'Edita la configuración, despliega y gestiona versiones' : 'Conecta una app desde un repositorio Git'}</div>
          </div>
        </div>
        <button className="btn btn-accent" onClick={save} disabled={saving}>{saving ? 'Guardando...' : (isEdit ? 'Guardar cambios' : 'Crear app')}</button>
      </div>

      {/* ---- Datos básicos ---- */}
      <div className="card card-pad mb">
        <h3 className="mb">Información</h3>
        <div className="row" style={{ gap: 20, alignItems: 'flex-start' }}>
          <div style={{ textAlign: 'center' }}>
            <AppIcon app={form} size="lg" />
            <label className="btn btn-ghost btn-sm" style={{ marginTop: 10, cursor: 'pointer' }}>
              <Icon name="upload" size={14} /> Icono
              <input type="file" accept="image/*" hidden onChange={uploadIcon} />
            </label>
          </div>
          <div className="grow">
            <Field label="Nombre de la app"><input className="input" value={form.name} onChange={(e) => set('name', e.target.value)} placeholder="Mi App Interna" /></Field>
            <Field label="Descripción"><textarea className="textarea" rows={2} value={form.description} onChange={(e) => set('description', e.target.value)} placeholder="¿Qué hace esta app?" /></Field>
          </div>
        </div>
        <div className="grid2">
          <Field label="Categoría">
            <input className="input" list="cats" value={form.category} onChange={(e) => set('category', e.target.value)} />
            <datalist id="cats">{CATEGORIES.map((c) => <option key={c} value={c} />)}</datalist>
          </Field>
          <Field label="Estado">
            <select className="select" value={form.status} onChange={(e) => set('status', e.target.value)}>
              <option value="stable">Estable</option>
              <option value="beta">Beta (sólo testers / autorizados)</option>
              <option value="maintenance">Mantenimiento</option>
            </select>
          </Field>
        </div>
        <div className="grid2">
          <div className="row between card" style={{ padding: '12px 16px' }}>
            <div><strong style={{ fontSize: 14 }}>Activa</strong><div className="faint" style={{ fontSize: 12 }}>Visible en el catálogo</div></div>
            <Toggle on={form.active} onChange={(v) => set('active', v)} />
          </div>
          <div className="row between card" style={{ padding: '12px 16px' }}>
            <div><strong style={{ fontSize: 14 }}>Destacada</strong><div className="faint" style={{ fontSize: 12 }}>Aparece en "Destacadas"</div></div>
            <Toggle on={form.featured} onChange={(v) => set('featured', v)} />
          </div>
        </div>
        <Field label="Orden de aparición" hint="Menor número = aparece primero">
          <input className="input" type="number" value={form.sort_order} onChange={(e) => set('sort_order', Number(e.target.value))} style={{ maxWidth: 160 }} />
        </Field>
      </div>

      {/* ---- Conexión Git ---- */}
      <div className="card card-pad mb">
        <div className="row" style={{ gap: 8, marginBottom: 14 }}><Icon name="link" size={18} /><h3>Conexión con Git</h3></div>
        <Field label="URL del repositorio Git" hint="HTTPS o SSH. Para repos privados usa un token en la URL o configura una llave SSH en el servidor.">
          <input className="input" value={form.repo_url || ''} onChange={(e) => set('repo_url', e.target.value)} placeholder="https://github.com/usuario/mi-app.git" />
        </Field>
        <div className="grid2">
          <Field label="Branch"><input className="input" value={form.branch} onChange={(e) => set('branch', e.target.value)} placeholder="main" /></Field>
          <Field label="Output folder" hint="dist, build u out"><input className="input" value={form.output_folder} onChange={(e) => set('output_folder', e.target.value)} placeholder="dist" /></Field>
        </div>
        <div className="grid2">
          <Field label="Install command"><input className="input" value={form.install_command} onChange={(e) => set('install_command', e.target.value)} placeholder="npm install" /></Field>
          <Field label="Build command"><input className="input" value={form.build_command} onChange={(e) => set('build_command', e.target.value)} placeholder="npm run build" /></Field>
        </div>
        <Field label="URL final publicada" hint="Se genera automáticamente al desplegar">
          <input className="input" value={form.app_url || ''} readOnly placeholder="Se asigna tras el primer deploy" style={{ background: 'var(--surface-2)' }} />
        </Field>
      </div>

      {/* ---- Permisos ---- */}
      <div className="card card-pad mb">
        <div className="row" style={{ gap: 8, marginBottom: 6 }}><Icon name="shield" size={18} /><h3>Usuarios permitidos</h3></div>
        <p className="muted" style={{ fontSize: 13, marginBottom: 14 }}>
          Si no seleccionas a nadie, la app es visible para <strong>todos los usuarios autenticados</strong>. Si seleccionas usuarios, sólo ellos podrán verla y abrirla (los admins siempre pueden).
        </p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 8 }}>
          {users.filter((u) => u.role !== 'admin').map((u) => {
            const on = form.allowed_users.includes(u.id);
            return (
              <label key={u.id} className="card row between" style={{ padding: '10px 14px', cursor: 'pointer' }}>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontWeight: 600, fontSize: 14, overflow: 'hidden', textOverflow: 'ellipsis' }}>{u.name}</div>
                  <div className="faint" style={{ fontSize: 12 }}>{u.role}</div>
                </div>
                <input type="checkbox" checked={on} onChange={(e) => {
                  const s = new Set(form.allowed_users);
                  e.target.checked ? s.add(u.id) : s.delete(u.id);
                  set('allowed_users', [...s]);
                }} />
              </label>
            );
          })}
          {users.filter((u) => u.role !== 'admin').length === 0 && <div className="muted">No hay usuarios (sólo el admin). Crea usuarios en la sección Usuarios.</div>}
        </div>
      </div>

      {isEdit && app && <DeploySection app={app} onChanged={async () => { const { app } = await api.get(`/apps/${id}`); setApp(app); set('app_url', app.app_url); }} />}

      <style>{`.grid2 { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; } @media (max-width: 640px){ .grid2{ grid-template-columns: 1fr; } }`}</style>
    </div>
  );
}

// ---- Sección de deploy + versiones + logs en vivo ----
function DeploySection({ app, onChanged }) {
  const toast = useToast();
  const [deployments, setDeployments] = useState([]);
  const [versions, setVersions] = useState([]);
  const [activeDep, setActiveDep] = useState(null);
  const pollRef = useRef(null);

  const load = async () => {
    try {
      const [d, v] = await Promise.all([api.get(`/apps/${app.id}/deployments`), api.get(`/apps/${app.id}/versions`)]);
      setDeployments(d.deployments); setVersions(v.versions);
    } catch { /* noop */ }
  };
  useEffect(() => { load(); return () => clearInterval(pollRef.current); }, [app.id]); // eslint-disable-line

  const pollLogs = (depId) => {
    clearInterval(pollRef.current);
    pollRef.current = setInterval(async () => {
      try {
        const { deployment } = await api.get(`/deployments/${depId}`);
        setActiveDep(deployment);
        if (['success', 'failed', 'rolledback'].includes(deployment.status)) {
          clearInterval(pollRef.current);
          load(); onChanged?.();
          toast[deployment.status === 'success' ? 'success' : 'error'](`Deploy ${deployment.status}`);
        }
      } catch { clearInterval(pollRef.current); }
    }, 1500);
  };

  const deploy = async () => {
    try {
      const { deployment } = await api.post(`/apps/${app.id}/deploy`);
      setActiveDep({ ...deployment, logs: 'Iniciando build...\n' });
      pollLogs(deployment.id);
      load();
    } catch (e) { toast.error(e.message); }
  };

  const rollback = async (versionNumber) => {
    try { await api.post(`/apps/${app.id}/rollback`, { version_number: versionNumber }); toast.success(`Rollback a v${versionNumber}`); load(); onChanged?.(); }
    catch (e) { toast.error(e.message); }
  };

  const DEP_BADGE = { success: 'badge-stable', failed: 'badge-maintenance', running: 'badge-beta', queued: 'badge-off', rolledback: 'badge-beta' };

  return (
    <>
      <div className="card card-pad mb">
        <div className="row between mb">
          <div className="row" style={{ gap: 8 }}><Icon name="rocket" size={18} /><h3>Build & Deploy</h3></div>
          <div className="row gap-sm">
            {app.app_url && <a className="btn btn-ghost btn-sm" href={`/apps/${app.slug}/`} target="_blank" rel="noreferrer"><Icon name="link" size={14} /> Abrir publicada</a>}
            <button className="btn btn-accent btn-sm" onClick={deploy}><Icon name="rocket" size={15} /> Desplegar ahora</button>
          </div>
        </div>

        {activeDep && (
          <div style={{ marginBottom: 16 }}>
            <div className="row between mb">
              <strong style={{ fontSize: 13 }}>Logs del build (v{activeDep.version_number})</strong>
              <span className={`badge ${DEP_BADGE[activeDep.status] || 'badge-off'}`}>{activeDep.status}</span>
            </div>
            <pre className="logs">{activeDep.logs || 'Sin salida aún...'}</pre>
          </div>
        )}

        <div className="faint" style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', marginBottom: 8 }}>Historial de deployments</div>
        {deployments.length === 0 ? <div className="muted" style={{ fontSize: 14 }}>Aún no hay deployments.</div> : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {deployments.slice(0, 6).map((d) => (
              <div key={d.id} className="row between" style={{ padding: '8px 0', borderBottom: '1px solid var(--border)' }}>
                <div className="row gap-sm">
                  <span className={`badge ${DEP_BADGE[d.status] || 'badge-off'}`}>{d.status}</span>
                  <span style={{ fontSize: 13 }}>v{d.version_number}</span>
                </div>
                <button className="btn btn-ghost btn-sm" onClick={() => setActiveDep(d)}><Icon name="terminal" size={14} /> Ver logs</button>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="card card-pad mb">
        <div className="row" style={{ gap: 8, marginBottom: 14 }}><Icon name="clock" size={18} /><h3>Versiones</h3></div>
        {versions.length === 0 ? <div className="muted" style={{ fontSize: 14 }}>Sin versiones publicadas.</div> : (
          <div className="table-wrap" style={{ border: 'none' }}>
            <table className="table">
              <thead><tr><th>Versión</th><th>Estado</th><th>Fecha</th><th style={{ textAlign: 'right' }}>Acción</th></tr></thead>
              <tbody>
                {versions.map((v) => (
                  <tr key={v.id}>
                    <td><strong>v{v.version_number}</strong></td>
                    <td>{v.status === 'active' ? <span className="badge badge-stable">Activa</span> : <span className="badge badge-off">Archivada</span>}</td>
                    <td className="faint" style={{ fontSize: 13 }}>{new Date((v.created_at || '').replace(' ', 'T')).toLocaleString()}</td>
                    <td style={{ textAlign: 'right' }}>
                      {v.status !== 'active' && <button className="btn btn-ghost btn-sm" onClick={() => rollback(v.version_number)}><Icon name="reload" size={14} /> Rollback</button>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <style>{`.logs { background: #06101f; color: #b9c7e0; padding: 14px; border-radius: 12px; font-size: 12px;
        line-height: 1.6; max-height: 320px; overflow: auto; white-space: pre-wrap; word-break: break-word;
        font-family: ui-monospace, 'SF Mono', Menlo, monospace; border: 1px solid #16243f; }`}</style>
    </>
  );
}
