import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import { Avatar, Field, Toggle } from '../components/ui';
import ChangePinModal from '../components/ChangePinModal';
import Icon from '../components/Icon';

const ROLE_LABEL = { super_admin: 'Super Admin', admin: 'Administrador', tester: 'Tester', user: 'Usuario' };

export default function Profile() {
  const { user, updateUser, logout } = useAuth();
  const { theme, toggle } = useTheme();
  const toast = useToast();
  const navigate = useNavigate();
  const [displayName, setDisplayName] = useState(user?.display_name || '');
  const [busy, setBusy] = useState(false);
  const [pinModal, setPinModal] = useState(false);

  const save = async () => {
    setBusy(true);
    try {
      const { user: updated } = await api.put('/users/me', { display_name: displayName });
      updateUser(updated);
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
            <h2>{user?.display_name}</h2>
            <div className="muted"><code>{user?.username}</code></div>
            <span className="badge badge-beta" style={{ marginTop: 8 }}>{ROLE_LABEL[user?.role] || user?.role}</span>
          </div>
        </div>
      </div>

      <div className="card card-pad mb">
        <h3 className="mb">Datos de la cuenta</h3>
        <Field label="Usuario" hint="El usuario no se puede cambiar">
          <input className="input" value={user?.username || ''} readOnly style={{ background: 'var(--surface-2)' }} />
        </Field>
        <Field label="Nombre visible"><input className="input" value={displayName} onChange={(e) => setDisplayName(e.target.value)} /></Field>
        <div className="row gap-sm">
          <button className="btn btn-primary" onClick={save} disabled={busy}>{busy ? 'Guardando...' : 'Guardar cambios'}</button>
          <button className="btn btn-ghost" onClick={() => setPinModal(true)}><Icon name="shield" size={16} /> Cambiar PIN</button>
        </div>
      </div>

      <div className="card card-pad mb">
        <div className="row between">
          <div><h3>Apariencia</h3><div className="muted" style={{ fontSize: 13 }}>Modo oscuro</div></div>
          <Toggle on={theme === 'dark'} onChange={toggle} />
        </div>
      </div>

      <button className="btn btn-danger" onClick={doLogout}><Icon name="logout" size={16} /> Cerrar sesión</button>

      {pinModal && <ChangePinModal onClose={() => setPinModal(false)} />}
    </div>
  );
}
