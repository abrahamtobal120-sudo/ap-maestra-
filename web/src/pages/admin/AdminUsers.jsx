import { useState, useEffect } from 'react';
import api from '../../api/client';
import { useFetch } from '../../hooks/useFetch';
import Icon from '../../components/Icon';
import { Spinner, EmptyState, Modal, Field, Toggle, Avatar } from '../../components/ui';
import { useToast } from '../../context/ToastContext';
import { useAuth } from '../../context/AuthContext';

const ROLE_LABEL = { admin: 'Administrador', user: 'Usuario', tester: 'Tester' };
const ROLE_BADGE = { admin: 'badge-beta', tester: 'badge-maintenance', user: 'badge-off' };

export default function AdminUsers() {
  const { data, loading, reload } = useFetch('/users');
  const { user: me } = useAuth();
  const toast = useToast();
  const [editing, setEditing] = useState(null);
  const [apps, setApps] = useState([]);
  const [confirm, setConfirm] = useState(null);

  useEffect(() => { api.get('/apps').then((d) => setApps(d.apps)).catch(() => {}); }, []);

  if (loading) return <Spinner />;
  const users = data?.users || [];

  const remove = async () => {
    try { await api.del(`/users/${confirm.id}`); toast.success('Usuario eliminado'); setConfirm(null); reload(); }
    catch (e) { toast.error(e.message); }
  };

  return (
    <div>
      <div className="page-head">
        <div><h1>Usuarios</h1><div className="muted">Roles, permisos y acceso por app</div></div>
        <button className="btn btn-accent" onClick={() => setEditing({ role: 'user', active: true, allowed_apps: [] })}><Icon name="plus" size={16} /> Nuevo usuario</button>
      </div>

      {users.length === 0 ? <EmptyState icon="👤" title="Sin usuarios" /> : (
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Usuario</th><th>Rol</th><th>Apps</th><th>Estado</th><th style={{ textAlign: 'right' }}>Acciones</th></tr></thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <td><div className="row" style={{ gap: 11 }}><Avatar user={u} size={36} />
                    <div><div style={{ fontWeight: 600 }}>{u.name}</div><div className="faint" style={{ fontSize: 12 }}>{u.email}</div></div></div></td>
                  <td><span className={`badge ${ROLE_BADGE[u.role]}`}>{ROLE_LABEL[u.role]}</span></td>
                  <td className="muted">{u.role === 'admin' ? 'Todas' : (u.allowed_apps?.length ? `${u.allowed_apps.length} asignadas` : 'Por app')}</td>
                  <td>{u.active ? <span className="badge badge-stable">Activo</span> : <span className="badge badge-off">Inactivo</span>}</td>
                  <td><div className="row gap-sm" style={{ justifyContent: 'flex-end' }}>
                    <button className="btn btn-icon btn-ghost btn-sm" onClick={() => setEditing(u)}><Icon name="edit" size={15} /></button>
                    {u.id !== me.id && <button className="btn btn-icon btn-ghost btn-sm" onClick={() => setConfirm(u)}><Icon name="trash" size={15} /></button>}
                  </div></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {editing && <UserModal user={editing} apps={apps} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); reload(); }} />}
      {confirm && (
        <Modal title="Eliminar usuario" onClose={() => setConfirm(null)}
          footer={<><button className="btn btn-ghost" onClick={() => setConfirm(null)}>Cancelar</button><button className="btn btn-danger" onClick={remove}>Eliminar</button></>}>
          <p>¿Eliminar a <strong>{confirm.name}</strong>?</p>
        </Modal>
      )}
    </div>
  );
}

function UserModal({ user, apps, onClose, onSaved }) {
  const toast = useToast();
  const isEdit = !!user.id;
  const [f, setF] = useState({ name: user.name || '', email: user.email || '', password: '', role: user.role || 'user', active: user.active !== false, allowed_apps: user.allowed_apps || [] });
  const [saving, setSaving] = useState(false);
  const set = (k, v) => setF((s) => ({ ...s, [k]: v }));

  const save = async () => {
    if (!f.name || !f.email || (!isEdit && !f.password)) return toast.error('Completa nombre, email y contraseña');
    setSaving(true);
    try {
      if (isEdit) {
        const body = { name: f.name, email: f.email, role: f.role, active: f.active, allowed_apps: f.allowed_apps };
        if (f.password) body.password = f.password;
        await api.put(`/users/${user.id}`, body);
      } else {
        await api.post('/users', f);
      }
      toast.success(isEdit ? 'Usuario actualizado' : 'Usuario creado');
      onSaved();
    } catch (e) { toast.error(e.message); }
    finally { setSaving(false); }
  };

  return (
    <Modal title={isEdit ? 'Editar usuario' : 'Nuevo usuario'} onClose={onClose}
      footer={<><button className="btn btn-ghost" onClick={onClose}>Cancelar</button><button className="btn btn-accent" onClick={save} disabled={saving}>{saving ? 'Guardando...' : 'Guardar'}</button></>}>
      <Field label="Nombre"><input className="input" value={f.name} onChange={(e) => set('name', e.target.value)} /></Field>
      <Field label="Email"><input className="input" type="email" value={f.email} onChange={(e) => set('email', e.target.value)} /></Field>
      <Field label={isEdit ? 'Nueva contraseña (opcional)' : 'Contraseña'}><input className="input" type="password" value={f.password} onChange={(e) => set('password', e.target.value)} placeholder={isEdit ? 'Dejar vacío para no cambiar' : ''} /></Field>
      <div className="row" style={{ gap: 16 }}>
        <Field label="Rol"><select className="select" value={f.role} onChange={(e) => set('role', e.target.value)}>
          <option value="user">Usuario</option><option value="tester">Tester</option><option value="admin">Administrador</option>
        </select></Field>
        <div className="field" style={{ flex: 1 }}><label>Activo</label><div style={{ paddingTop: 6 }}><Toggle on={f.active} onChange={(v) => set('active', v)} /></div></div>
      </div>

      {f.role !== 'admin' && (
        <Field label="Apps asignadas" hint="Acceso explícito además de las apps públicas">
          <div style={{ maxHeight: 180, overflowY: 'auto', display: 'grid', gap: 6 }}>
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
