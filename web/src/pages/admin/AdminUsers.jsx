import { useState, useEffect } from 'react';
import api from '../../api/client';
import { useFetch } from '../../hooks/useFetch';
import Icon from '../../components/Icon';
import { Spinner, EmptyState, Modal, Field, Toggle, Avatar } from '../../components/ui';
import { useToast } from '../../context/ToastContext';
import { useAuth } from '../../context/AuthContext';

const ROLE_LABEL = { super_admin: 'Super Admin', admin: 'Administrador', tester: 'Tester', user: 'Usuario' };
const ROLE_BADGE = { super_admin: 'badge-beta', admin: 'badge-beta', tester: 'badge-maintenance', user: 'badge-off' };
const fmt = (s) => (s ? new Date(s.replace(' ', 'T')).toLocaleString() : 'Nunca');

// Sugerencia .zentrix en el cliente (equivalente a la del backend)
const suggestUsername = (raw) => {
  let b = String(raw || '').trim().toLowerCase()
    .replace(/@.*/g, '').replace(/\.zentrix$/g, '').replace(/[^a-z0-9._-]/g, '').replace(/^[._-]+|[._-]+$/g, '');
  return `${b || 'usuario'}.zentrix`;
};

export default function AdminUsers() {
  const { data, loading, reload } = useFetch('/users');
  const { user: me, isSuperAdmin } = useAuth();
  const toast = useToast();
  const [apps, setApps] = useState([]);
  const [editing, setEditing] = useState(null);
  const [pinFor, setPinFor] = useState(null);
  const [detailsFor, setDetailsFor] = useState(null);
  const [confirm, setConfirm] = useState(null);

  useEffect(() => { api.get('/apps').then((d) => setApps(d.apps)).catch(() => {}); }, []);

  if (loading) return <Spinner />;
  const users = data?.users || [];

  const canManage = (t) => isSuperAdmin || ['user', 'tester'].includes(t.role);

  const setStatus = async (u, patch) => {
    try { await api.patch(`/users/${u.id}/status`, patch); reload(); toast.success('Estado actualizado'); }
    catch (e) { toast.error(e.message); }
  };
  const remove = async () => {
    try { await api.del(`/users/${confirm.id}`); toast.success('Usuario eliminado'); setConfirm(null); reload(); }
    catch (e) { toast.error(e.message); }
  };

  return (
    <div>
      <div className="page-head">
        <div><h1>Usuarios</h1><div className="muted">Acceso privado .zentrix · roles y permisos</div></div>
        <button className="btn btn-accent" onClick={() => setEditing({ role: 'user', active: true, allowed_apps: [] })}>
          <Icon name="plus" size={16} /> Nuevo usuario
        </button>
      </div>

      {users.length === 0 ? <EmptyState icon="👤" title="Sin usuarios" /> : (
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Usuario</th><th>Rol</th><th>Apps</th><th>Estado</th><th>Último acceso</th><th style={{ textAlign: 'right' }}>Acciones</th></tr></thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <td><div className="row" style={{ gap: 11 }}><Avatar user={u} size={36} />
                    <div><div style={{ fontWeight: 600 }}>{u.display_name}</div><div className="faint" style={{ fontSize: 12 }}><code>{u.username}</code></div></div></div></td>
                  <td><span className={`badge ${ROLE_BADGE[u.role]}`}>{ROLE_LABEL[u.role]}</span></td>
                  <td className="muted">{u.role === 'super_admin' || u.role === 'admin' ? 'Todas' : (u.allowed_apps?.length ? `${u.allowed_apps.length}` : 'Públicas')}</td>
                  <td>
                    {u.blocked ? <span className="badge badge-maintenance">Bloqueado</span>
                      : u.active ? <span className="badge badge-stable">Activo</span>
                      : <span className="badge badge-off">Inactivo</span>}
                  </td>
                  <td className="faint" style={{ fontSize: 13 }}>{fmt(u.last_login_at)}</td>
                  <td>
                    <div className="row gap-sm" style={{ justifyContent: 'flex-end' }}>
                      <button className="btn btn-icon btn-ghost btn-sm" title="Actividad / intentos" onClick={() => setDetailsFor(u)}><Icon name="activity" size={15} /></button>
                      {canManage(u) && <>
                        <button className="btn btn-icon btn-ghost btn-sm" title="Editar" onClick={() => setEditing(u)}><Icon name="edit" size={15} /></button>
                        <button className="btn btn-icon btn-ghost btn-sm" title="Cambiar PIN" onClick={() => setPinFor(u)}><Icon name="shield" size={15} /></button>
                        {u.role !== 'super_admin' && (
                          <button className="btn btn-icon btn-ghost btn-sm" title={u.blocked ? 'Desbloquear' : 'Bloquear'} onClick={() => setStatus(u, { blocked: !u.blocked })}>
                            <Icon name={u.blocked ? 'check' : 'x'} size={15} />
                          </button>
                        )}
                      </>}
                      {isSuperAdmin && u.id !== me.id && u.role !== 'super_admin' && (
                        <button className="btn btn-icon btn-ghost btn-sm" title="Eliminar" onClick={() => setConfirm(u)}><Icon name="trash" size={15} /></button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {editing && <UserModal user={editing} apps={apps} isSuperAdmin={isSuperAdmin} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); reload(); }} />}
      {pinFor && <PinModal user={pinFor} onClose={() => setPinFor(null)} />}
      {detailsFor && <DetailsModal user={detailsFor} onClose={() => setDetailsFor(null)} />}
      {confirm && (
        <Modal title="Eliminar usuario" onClose={() => setConfirm(null)}
          footer={<><button className="btn btn-ghost" onClick={() => setConfirm(null)}>Cancelar</button><button className="btn btn-danger" onClick={remove}>Eliminar</button></>}>
          <p>¿Eliminar a <strong>{confirm.display_name}</strong> (<code>{confirm.username}</code>)?</p>
        </Modal>
      )}
    </div>
  );
}

function UserModal({ user, apps, isSuperAdmin, onClose, onSaved }) {
  const toast = useToast();
  const isEdit = !!user.id;
  const [f, setF] = useState({
    username: user.username || '', pin: '', display_name: user.display_name || '',
    role: user.role || 'user', active: user.active !== false, allowed_apps: user.allowed_apps || [],
  });
  const [saving, setSaving] = useState(false);
  const set = (k, v) => setF((s) => ({ ...s, [k]: v }));

  const roles = isSuperAdmin ? ['user', 'tester', 'admin', 'super_admin'] : ['user', 'tester'];
  const needsSuffix = f.username && !f.username.toLowerCase().endsWith('.zentrix') && !f.username.includes('@');
  const suggestion = suggestUsername(f.username);

  const save = async () => {
    if (!f.display_name.trim()) return toast.error('El nombre visible es obligatorio');
    if (!isEdit) {
      const uname = f.username.trim().toLowerCase();
      if (!uname.endsWith('.zentrix')) return toast.error('El usuario debe terminar en .zentrix');
      if (uname.includes('@') || /\s/.test(uname)) return toast.error('Usuario inválido (sin correos ni espacios)');
      if (f.pin.length < 6) return toast.error('El PIN inicial debe tener al menos 6 caracteres');
    }
    setSaving(true);
    try {
      if (isEdit) {
        await api.put(`/users/${user.id}`, { display_name: f.display_name, role: f.role, active: f.active, allowed_apps: f.allowed_apps });
      } else {
        await api.post('/users', { username: f.username.trim().toLowerCase(), pin: f.pin, display_name: f.display_name, role: f.role, active: f.active, allowed_apps: f.allowed_apps });
      }
      toast.success(isEdit ? 'Usuario actualizado' : 'Usuario creado');
      onSaved();
    } catch (e) { toast.error(e.message); }
    finally { setSaving(false); }
  };

  return (
    <Modal title={isEdit ? `Editar ${user.display_name}` : 'Nuevo usuario'} onClose={onClose}
      footer={<><button className="btn btn-ghost" onClick={onClose}>Cancelar</button><button className="btn btn-accent" onClick={save} disabled={saving}>{saving ? 'Guardando...' : 'Guardar'}</button></>}>
      {!isEdit ? (
        <Field label="Usuario" hint="Debe terminar en .zentrix · sin correos ni espacios">
          <input className="input" value={f.username} autoCapitalize="none" spellCheck="false"
            placeholder="juan.zentrix" onChange={(e) => set('username', e.target.value.replace(/\s/g, ''))} />
          {needsSuffix && (
            <button type="button" className="chip" style={{ marginTop: 8 }} onClick={() => set('username', suggestion)}>
              ¿Quisiste decir <strong style={{ marginLeft: 4 }}>{suggestion}</strong>? · usar
            </button>
          )}
        </Field>
      ) : (
        <Field label="Usuario"><input className="input" value={f.username} readOnly style={{ background: 'var(--surface-2)' }} /></Field>
      )}

      <Field label="Nombre visible"><input className="input" value={f.display_name} onChange={(e) => set('display_name', e.target.value)} placeholder="Juan Pérez" /></Field>

      {!isEdit && (
        <Field label="PIN inicial" hint="Mínimo 6 caracteres. El usuario deberá cambiarlo al entrar.">
          <input className="input" type="text" value={f.pin} onChange={(e) => set('pin', e.target.value)} placeholder="••••••" />
        </Field>
      )}

      <div className="row" style={{ gap: 16 }}>
        <Field label="Rol">
          <select className="select" value={f.role} onChange={(e) => set('role', e.target.value)}>
            {roles.map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}
          </select>
        </Field>
        <div className="field" style={{ flex: 1 }}><label>Activo</label><div style={{ paddingTop: 6 }}><Toggle on={f.active} onChange={(v) => set('active', v)} /></div></div>
      </div>

      {!['super_admin', 'admin'].includes(f.role) && (
        <Field label="Apps permitidas" hint="Vacío = sólo apps públicas">
          <div style={{ maxHeight: 170, overflowY: 'auto', display: 'grid', gap: 6 }}>
            {apps.map((a) => {
              const on = f.allowed_apps.includes(a.id);
              return (
                <label key={a.id} className="row between card" style={{ padding: '8px 12px', cursor: 'pointer' }}>
                  <span style={{ fontSize: 14 }}>{a.name}</span>
                  <input type="checkbox" checked={on} onChange={(e) => {
                    const s = new Set(f.allowed_apps); e.target.checked ? s.add(a.id) : s.delete(a.id); set('allowed_apps', [...s]);
                  }} />
                </label>
              );
            })}
            {apps.length === 0 && <div className="muted" style={{ fontSize: 13 }}>No hay apps todavía.</div>}
          </div>
        </Field>
      )}
    </Modal>
  );
}

function PinModal({ user, onClose }) {
  const toast = useToast();
  const [pin, setPin] = useState('');
  const [busy, setBusy] = useState(false);
  const save = async () => {
    if (pin.length < 6) return toast.error('El PIN debe tener al menos 6 caracteres');
    setBusy(true);
    try { await api.post(`/users/${user.id}/pin`, { pin }); toast.success('PIN cambiado. El usuario deberá actualizarlo.'); onClose(); }
    catch (e) { toast.error(e.message); }
    finally { setBusy(false); }
  };
  return (
    <Modal title={`Cambiar PIN · ${user.display_name}`} onClose={onClose}
      footer={<><button className="btn btn-ghost" onClick={onClose}>Cancelar</button><button className="btn btn-accent" onClick={save} disabled={busy}>Establecer PIN</button></>}>
      <p className="muted" style={{ marginBottom: 14 }}>Se cerrarán las sesiones de <code>{user.username}</code> y se le pedirá cambiarlo al entrar.</p>
      <Field label="Nuevo PIN"><input className="input" type="text" value={pin} onChange={(e) => setPin(e.target.value)} placeholder="••••••" autoFocus /></Field>
    </Modal>
  );
}

const LOGIN_BADGE = { success: 'badge-stable', failed: 'badge-maintenance', blocked: 'badge-maintenance', inactive: 'badge-off' };
function DetailsModal({ user, onClose }) {
  const [tab, setTab] = useState('logins');
  const { data: logsData } = useFetch(`/users/${user.id}/login-logs`, [user.id]);
  const { data: actData } = useFetch(`/users/${user.id}/activity`, [user.id]);
  const logs = logsData?.logs || [];
  const activity = actData?.activity || [];

  return (
    <Modal wide title={`${user.display_name} · ${user.username}`} onClose={onClose}>
      <div className="chips mb">
        <span className={`chip ${tab === 'logins' ? 'active' : ''}`} onClick={() => setTab('logins')}>Intentos de login</span>
        <span className={`chip ${tab === 'activity' ? 'active' : ''}`} onClick={() => setTab('activity')}>Actividad</span>
      </div>
      {tab === 'logins' ? (
        logs.length === 0 ? <div className="muted">Sin intentos registrados.</div> : (
          <div style={{ display: 'grid', gap: 6 }}>
            {logs.map((l) => (
              <div key={l.id} className="row between" style={{ padding: '8px 0', borderBottom: '1px solid var(--border)' }}>
                <div className="row gap-sm"><span className={`badge ${LOGIN_BADGE[l.status] || 'badge-off'}`}>{l.status}</span>
                  <span className="faint" style={{ fontSize: 12 }}>{l.ip_address || '—'}</span></div>
                <span className="faint" style={{ fontSize: 12 }}>{fmt(l.created_at)}</span>
              </div>
            ))}
          </div>
        )
      ) : (
        activity.length === 0 ? <div className="muted">Sin actividad.</div> : (
          <div style={{ display: 'grid', gap: 6 }}>
            {activity.map((a) => (
              <div key={a.id} className="row between" style={{ padding: '8px 0', borderBottom: '1px solid var(--border)' }}>
                <span style={{ fontSize: 14 }}>{a.action}{a.app_name ? <span className="muted"> · {a.app_name}</span> : ''}</span>
                <span className="faint" style={{ fontSize: 12 }}>{fmt(a.created_at)}</span>
              </div>
            ))}
          </div>
        )
      )}
    </Modal>
  );
}
