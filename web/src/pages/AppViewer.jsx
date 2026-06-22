import { useEffect, useRef, useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api/client';
import Icon from '../components/Icon';
import { Modal, Field, Spinner } from '../components/ui';
import { useToast } from '../context/ToastContext';

export default function AppViewer() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const frameRef = useRef(null);
  const wrapRef = useRef(null);

  const [app, setApp] = useState(null);
  const [src, setSrc] = useState(null);
  const [mode, setMode] = useState('loading'); // loading | app | maintenance | denied | unpublished | offline | error
  const [frameLoading, setFrameLoading] = useState(true);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportMsg, setReportMsg] = useState('');
  const [isFull, setIsFull] = useState(false);

  const boot = useCallback(async () => {
    setMode('loading');
    try {
      const { app } = await api.get(`/apps/${slug}`);
      setApp(app);
      if (!app.active) return setMode('denied');
      if (app.status === 'maintenance') return setMode('maintenance');
      if (!app.app_url) return setMode('unpublished');

      await api.post(`/apps/${app.id}/open`);
      // Ruta relativa => mismo origen => la cookie de acceso viaja con el iframe
      setSrc(`/apps/${app.slug}/?t=${Date.now()}`);
      setFrameLoading(true);
      setMode('app');
    } catch (e) {
      if (e.offline) return setMode('offline');
      if (e.status === 403) return setMode('denied');
      if (e.status === 503) return setMode('maintenance');
      if (e.status === 409) return setMode('unpublished');
      setMode('error');
    }
  }, [slug]);

  useEffect(() => { boot(); }, [boot]);

  useEffect(() => {
    const h = () => setIsFull(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', h);
    return () => document.removeEventListener('fullscreenchange', h);
  }, []);

  const reload = () => { setFrameLoading(true); setSrc(`/apps/${app.slug}/?t=${Date.now()}`); };
  const toggleFull = () => {
    if (document.fullscreenElement) document.exitFullscreen();
    else wrapRef.current?.requestFullscreen?.().catch(() => toast.error('Pantalla completa no disponible'));
  };
  const goBack = () => (window.history.length > 1 ? navigate(-1) : navigate('/'));

  const sendReport = async () => {
    if (!reportMsg.trim()) return;
    try {
      await api.post(`/apps/${app.id}/report`, { message: reportMsg.trim() });
      toast.success('Reporte enviado. ¡Gracias!');
      setReportOpen(false); setReportMsg('');
    } catch (e) { toast.error(e.message || 'No se pudo enviar'); }
  };

  return (
    <div className="viewer" ref={wrapRef}>
      <div className="viewer-bar with-safe-top">
        <button className="vb-btn" onClick={goBack} title="Volver"><Icon name="back" size={20} /></button>
        <div className="viewer-title">
          <strong>{app?.name || 'Cargando...'}</strong>
          {app && <span className="faint" style={{ fontSize: 12 }}>{app.category}</span>}
        </div>
        <div className="row gap-sm">
          <button className="vb-btn" onClick={reload} disabled={mode !== 'app'} title="Recargar"><Icon name="reload" size={19} /></button>
          <button className="vb-btn" onClick={toggleFull} disabled={mode !== 'app'} title="Pantalla completa"><Icon name="fullscreen" size={18} /></button>
          <button className="vb-btn report" onClick={() => setReportOpen(true)} title="Reportar problema"><Icon name="flag" size={18} /></button>
        </div>
      </div>

      <div className="viewer-body">
        {mode === 'loading' && <div className="viewer-center"><Spinner label="Abriendo app..." /></div>}

        {mode === 'app' && (
          <>
            {frameLoading && <div className="viewer-center frame-loading"><Spinner label={`Cargando ${app.name}...`} /></div>}
            <iframe
              ref={frameRef}
              key={src}
              src={src}
              title={app.name}
              className="viewer-frame"
              onLoad={() => setFrameLoading(false)}
              sandbox="allow-scripts allow-forms allow-same-origin allow-popups allow-modals allow-downloads allow-pointer-lock"
              allow="clipboard-write; fullscreen; geolocation; camera; microphone"
            />
          </>
        )}

        {mode === 'maintenance' && (
          <StateScreen icon="tool" title="App en mantenimiento"
            text={`${app?.name || 'Esta app'} está temporalmente en mantenimiento. Vuelve a intentarlo más tarde.`}
            action={<button className="btn btn-primary" onClick={boot}><Icon name="reload" size={16} /> Reintentar</button>} />
        )}
        {mode === 'offline' && (
          <StateScreen icon="wifi" title="Sin conexión"
            text="No pudimos conectar con el servidor. Revisa tu internet."
            action={<button className="btn btn-primary" onClick={boot}><Icon name="reload" size={16} /> Reintentar</button>} />
        )}
        {mode === 'denied' && (
          <StateScreen icon="shield" title="Acceso restringido"
            text="No tienes permiso para abrir esta app o está inactiva. Contacta al administrador." />
        )}
        {mode === 'unpublished' && (
          <StateScreen icon="rocket" title="App aún no publicada"
            text="Esta app todavía no tiene una versión publicada. El administrador debe desplegarla." />
        )}
        {mode === 'error' && (
          <StateScreen icon="bug" title="Algo salió mal"
            text="No se pudo abrir la app."
            action={<button className="btn btn-primary" onClick={boot}>Reintentar</button>} />
        )}
      </div>

      {reportOpen && (
        <Modal title="Reportar problema" onClose={() => setReportOpen(false)}
          footer={<>
            <button className="btn btn-ghost" onClick={() => setReportOpen(false)}>Cancelar</button>
            <button className="btn btn-accent" onClick={sendReport} disabled={!reportMsg.trim()}>Enviar reporte</button>
          </>}>
          <p className="muted" style={{ marginBottom: 16 }}>Cuéntanos qué falló en <strong>{app?.name}</strong>. El administrador lo recibirá.</p>
          <Field label="Descripción del problema">
            <textarea className="textarea" rows={5} placeholder="Ej: la pantalla se queda en blanco al abrir..."
              value={reportMsg} onChange={(e) => setReportMsg(e.target.value)} autoFocus />
          </Field>
        </Modal>
      )}

      <style>{`
        .viewer { position: fixed; inset: 0; background: var(--bg); display: flex; flex-direction: column; z-index: 100; }
        .viewer-bar { height: var(--topbar-h); flex: none; display: flex; align-items: center; gap: 12px;
          padding: 0 14px; background: var(--bg-elev); border-bottom: 1px solid var(--border); box-sizing: content-box; }
        .viewer-title { flex: 1; min-width: 0; display: flex; flex-direction: column; line-height: 1.2; }
        .viewer-title strong { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
        .vb-btn { width: 40px; height: 40px; border-radius: 11px; border: none; cursor: pointer;
          background: var(--surface-2); color: var(--text); display: grid; place-items: center; transition: background .15s; }
        .vb-btn:hover { background: var(--border); }
        .vb-btn:disabled { opacity: .4; cursor: not-allowed; }
        .vb-btn.report { color: #E03E3E; }
        .viewer-body { flex: 1; position: relative; background: #fff; }
        [data-theme='dark'] .viewer-body { background: #0A1428; }
        .viewer-frame { width: 100%; height: 100%; border: none; display: block; }
        .viewer-center { position: absolute; inset: 0; display: grid; place-items: center; }
        .frame-loading { background: var(--bg); z-index: 2; }
      `}</style>
    </div>
  );
}

function StateScreen({ icon, title, text, action }) {
  return (
    <div className="viewer-center" style={{ padding: 24 }}>
      <div style={{ textAlign: 'center', maxWidth: 380 }}>
        <div style={{ width: 84, height: 84, borderRadius: 24, margin: '0 auto 20px',
          display: 'grid', placeItems: 'center', background: 'var(--surface-2)', color: 'var(--text-faint)' }}>
          <Icon name={icon} size={40} />
        </div>
        <h2>{title}</h2>
        <p className="muted" style={{ margin: '10px 0 20px' }}>{text}</p>
        {action}
      </div>
    </div>
  );
}
