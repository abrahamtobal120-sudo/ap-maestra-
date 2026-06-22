import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import { Avatar, Field, Toggle } from '../components/ui';
import Icon from '../components/Icon';

const ROLE_LABEL = { admin: 'Administrador', user: 'Usuario', tester: 'Tester' };

export default function Profile() {
  const { user, updateUser, logout } = useAuth();
  const { theme, toggle } = useTheme();
  const toast = useToast();
  const navigate = useNavigate();
  const [name, setName] = useState(user?.name || '');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);

  const save = async () => {
    setBusy(true);
    try {
      const body = { name };
      if (password) body.password = password;
      const { user: updated } = await api.put('/users/me', body);
      updateUser(updated);
      setPassword('');
      toast.success('Perfil actualizado');
    } catch (e) { toast.error(e.message || 'No se pudo guardar'); }
    finally { setBusy(false); }
  };

  const uploadAvatar = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append('avatar', file);
    try {
      const { url } = await api.upload('/users/me/avatar', fd);
      updateUser({ avatar_url: url });
      toast.success('Foto actualizada');
    } catch (err) { toast.error(err.message || 'No se pudo subir'); }
  };

  const doLogout = async () => { await logout(); navigate('/login'); };

  return (
    <div style={{ maxWidth: 640 }}>
      <div className="page-head"><h1>Mi perfil</h1></div>

      <div className="card card-pad mb">
        <div className="row" style={{ gap: 18 }}>
          <label style={{ cursor: 'pointer', position: 'relative' }}>
            <Avatar user={user} size={72} />
            <span style={{ position: 'absolute', bottom: -2, right: -2, background: 'var(--blue)', color: '#fff',
              width: 26, height: 26, borderRadius: '50%', display: 'grid', placeItems: 'center', border: '2px solid var(--surface)' }}>
              <Icon name="edit" size={13} />
            </span>
            <input type="file" accept="image/*" hidden onChange={uploadAvatar} />
          </label>
          <div>
            <h2>{user?.name}</h2>
            <div className="muted">{user?.email}</div>
            <span className="badge badge-beta" style={{ marginTop: 8 }}>{ROLE_LABEL[user?.role] || user?.role}</span>
          </div>
        </div>
      </div>

      <div className="card card-pad mb">
        <h3 className="mb">Datos de la cuenta</h3>
        <Field label="Nombre"><input className="input" value={name} onChange={(e) => setName(e.target.value)} /></Field>
        <Field label="Nueva contraseña" hint="Déjala vacía para no cambiarla">
          <input className="input" type="password" placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} />
        </Field>
        <button className="btn btn-primary" onClick={save} disabled={busy}>{busy ? 'Guardando...' : 'Guardar cambios'}</button>
      </div>

      <div className="card card-pad mb">
        <div className="row between">
          <div><h3>Apariencia</h3><div className="muted" style={{ fontSize: 13 }}>Modo oscuro</div></div>
          <Toggle on={theme === 'dark'} onChange={toggle} />
        </div>
      </div>

      <button className="btn btn-danger" onClick={doLogout}><Icon name="logout" size={16} /> Cerrar sesión</button>
    </div>
  );
}
