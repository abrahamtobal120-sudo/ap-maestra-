import { useState, useEffect } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import Icon from './Icon';
import { Avatar } from './ui';
import ChangePinModal from './ChangePinModal';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

const USER_NAV = [
  { to: '/', icon: 'home', label: 'Inicio', end: true },
  { to: '/catalog', icon: 'grid', label: 'Catálogo' },
  { to: '/favorites', icon: 'star', label: 'Favoritos' },
  { to: '/recents', icon: 'clock', label: 'Recientes' },
  { to: '/categories', icon: 'folder', label: 'Categorías' },
];

const ADMIN_NAV = [
  { to: '/admin', icon: 'activity', label: 'Dashboard', end: true },
  { to: '/admin/apps', icon: 'apps', label: 'Apps' },
  { to: '/admin/users', icon: 'users', label: 'Usuarios' },
  { to: '/admin/deployments', icon: 'rocket', label: 'Deployments' },
  { to: '/admin/errors', icon: 'bug', label: 'Reportes' },
  { to: '/admin/activity', icon: 'terminal', label: 'Actividad' },
  { to: '/admin/settings', icon: 'settings', label: 'Configuración' },
];

function NavItems({ onNavigate }) {
  const { isAdmin } = useAuth();
  const item = (n) => (
    <NavLink key={n.to} to={n.to} end={n.end} onClick={onNavigate}
      className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
      <span className="ico"><Icon name={n.icon} size={19} /></span>
      {n.label}
    </NavLink>
  );
  return (
    <>
      <div className="nav-section">Mis apps</div>
      {USER_NAV.map(item)}
      {isAdmin && (
        <>
          <div className="nav-section">Administración</div>
          {ADMIN_NAV.map(item)}
        </>
      )}
    </>
  );
}

export default function Layout() {
  const { user, logout } = useAuth();
  const { theme, toggle } = useTheme();
  const navigate = useNavigate();
  const [drawer, setDrawer] = useState(false);
  const [pinModal, setPinModal] = useState(false);

  // Recomendación de cambiar el PIN inicial tras el primer acceso
  useEffect(() => { if (user?.must_change_pin) setPinModal(true); }, [user?.must_change_pin]);

  const doLogout = async () => { await logout(); navigate('/login'); };

  const Brand = () => (
    <div className="brand">
      <img src="/icon.svg" className="brand-logo" alt="Zentrix" />
      <div>
        <div className="brand-name">Zentrix</div>
        <div className="brand-sub">App Hub</div>
      </div>
    </div>
  );

  const Footer = () => (
    <>
      <NavLink to="/download" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`} onClick={() => setDrawer(false)}>
        <span className="ico"><Icon name="download" size={19} /></span>Descargar app
      </NavLink>
      <NavLink to="/profile" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`} onClick={() => setDrawer(false)}>
        <span className="ico"><Icon name="user" size={19} /></span>Mi perfil
      </NavLink>
      <div className="nav-item" onClick={toggle}>
        <span className="ico"><Icon name={theme === 'dark' ? 'sun' : 'moon'} size={19} /></span>
        {theme === 'dark' ? 'Modo claro' : 'Modo oscuro'}
      </div>
      <div className="nav-item" onClick={doLogout}>
        <span className="ico"><Icon name="logout" size={19} /></span>Cerrar sesión
      </div>
    </>
  );

  return (
    <div className="shell">
      {/* Sidebar escritorio */}
      <aside className="sidebar">
        <Brand />
        <div style={{ overflowY: 'auto', flex: 1, marginRight: -8, paddingRight: 8 }}>
          <NavItems onNavigate={() => {}} />
        </div>
        <div className="divider" />
        <Footer />
      </aside>

      {/* Drawer móvil */}
      {drawer && (
        <div className="modal-back" style={{ alignItems: 'stretch', justifyContent: 'flex-start' }} onMouseDown={(e) => e.target === e.currentTarget && setDrawer(false)}>
          <aside className="sidebar" style={{ display: 'flex', height: '100vh', boxShadow: 'var(--shadow-lg)' }}>
            <Brand />
            <div style={{ overflowY: 'auto', flex: 1 }}><NavItems onNavigate={() => setDrawer(false)} /></div>
            <div className="divider" />
            <Footer />
          </aside>
        </div>
      )}

      <div className="main">
        {/* Top bar móvil */}
        <div className="mobile-top with-safe-top">
          <button className="btn btn-icon btn-ghost" onClick={() => setDrawer(true)}><Icon name="menu" /></button>
          <div className="row grow" style={{ gap: 10 }}>
            <img src="/icon.svg" style={{ width: 30, height: 30, borderRadius: 9 }} alt="" />
            <strong>Zentrix App Hub</strong>
          </div>
          <button className="btn btn-icon btn-ghost" onClick={toggle}><Icon name={theme === 'dark' ? 'sun' : 'moon'} /></button>
          <NavLink to="/profile"><Avatar user={user} size={34} /></NavLink>
        </div>

        <main className="content"><Outlet /></main>
      </div>

      {/* Bottom nav móvil */}
      <nav className="bottom-nav">
        {USER_NAV.slice(0, 4).map((n) => (
          <NavLink key={n.to} to={n.to} end={n.end} className={({ isActive }) => `bn ${isActive ? 'active' : ''}`}>
            <Icon name={n.icon} size={21} />{n.label}
          </NavLink>
        ))}
        <NavLink to="/profile" className={({ isActive }) => `bn ${isActive ? 'active' : ''}`}>
          <Icon name="user" size={21} />Perfil
        </NavLink>
      </nav>

      {pinModal && <ChangePinModal recommended onClose={() => setPinModal(false)} />}
    </div>
  );
}
