import { useFetch } from '../../hooks/useFetch';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { Spinner, Toggle } from '../../components/ui';
import Icon from '../../components/Icon';
import api from '../../api/client';

export default function AdminSettings() {
  const { data: health } = useFetch('/health');
  const { data: dl, loading } = useFetch('/downloads');
  const { user } = useAuth();
  const { theme, toggle } = useTheme();

  if (loading) return <Spinner />;

  const steps = [
    ['Conecta', 'Crea una app en Apps → Nueva app y pega la URL del repositorio Git, branch y comandos.'],
    ['Construye', 'Pulsa "Desplegar ahora". El servidor clona, instala, ejecuta el build y toma la carpeta de salida.'],
    ['Publica', 'El build se publica en /apps/<slug>/ como URL interna privada, protegida por sesión.'],
    ['Aparece', 'La app entra al catálogo automáticamente. No necesitas actualizar el APK ni el DMG.'],
  ];

  return (
    <div style={{ maxWidth: 820 }}>
      <div className="page-head"><div><h1>Configuración</h1><div className="muted">Estado de la plataforma y preferencias</div></div></div>

      <div className="stat-grid mb">
        <div className="stat"><div className="l">Servicio</div><div className="v" style={{ fontSize: 18, color: health?.ok ? '#0d9b74' : '#E03E3E' }}>{health?.ok ? '● En línea' : '● Caído'}</div></div>
        <div className="stat"><div className="l">Versión app madre</div><div className="v" style={{ fontSize: 20 }}>v{dl?.version || '1.0.0'}</div></div>
        <div className="stat"><div className="l">Último update</div><div className="v" style={{ fontSize: 18 }}>{dl?.updated_at || '—'}</div></div>
      </div>

      <div className="card card-pad mb">
        <h3 className="mb">Cómo se publican las mini apps</h3>
        <div style={{ display: 'grid', gap: 12 }}>
          {steps.map(([t, d], i) => (
            <div key={t} className="row" style={{ gap: 14, alignItems: 'flex-start' }}>
              <div className="app-icon app-icon-sm" style={{ fontSize: 14 }}>{i + 1}</div>
              <div><strong>{t}</strong><div className="muted" style={{ fontSize: 14, lineHeight: 1.6 }}>{d}</div></div>
            </div>
          ))}
        </div>
      </div>

      <div className="card card-pad mb">
        <h3 className="mb">Binarios de instalación</h3>
        <div className="row between" style={{ padding: '10px 0', borderBottom: '1px solid var(--border)' }}>
          <div className="row gap-sm"><span>🤖</span><strong>Android (APK)</strong></div>
          {dl?.android?.available ? <a className="btn btn-ghost btn-sm" href={dl.android.url}><Icon name="download" size={14} /> {dl.android.size_mb} MB</a> : <span className="badge badge-off">No subido</span>}
        </div>
        <div className="row between" style={{ padding: '10px 0' }}>
          <div className="row gap-sm"><span></span><strong>Mac (DMG)</strong></div>
          {dl?.mac?.available ? <a className="btn btn-ghost btn-sm" href={dl.mac.url}><Icon name="download" size={14} /> {dl.mac.size_mb} MB</a> : <span className="badge badge-off">No subido</span>}
        </div>
        <p className="hint" style={{ marginTop: 12 }}>Coloca los binarios finales en la carpeta <code>downloads/</code> del servidor (ver docs de build).</p>
      </div>

      <div className="card card-pad mb">
        <div className="row between">
          <div><h3>Tema oscuro</h3><div className="muted" style={{ fontSize: 13 }}>Preferencia de esta sesión</div></div>
          <Toggle on={theme === 'dark'} onChange={toggle} />
        </div>
      </div>

      <div className="card card-pad">
        <h3 className="mb">Tu cuenta</h3>
        <div className="muted">{user?.display_name} · <code>{user?.username}</code> · {user?.role}</div>
      </div>
    </div>
  );
}
