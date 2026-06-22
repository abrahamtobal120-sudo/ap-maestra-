import { useFetch } from '../hooks/useFetch';
import Icon from '../components/Icon';
import { Spinner } from '../components/ui';
import OfflineScreen from '../components/OfflineScreen';

function PlatformCard({ icon, platform, info, steps }) {
  return (
    <div className="card card-pad">
      <div className="row between mb">
        <div className="row" style={{ gap: 14 }}>
          <div className="app-icon" style={{ background: 'var(--navy)' }}>{icon}</div>
          <div><h2>{platform}</h2><div className="muted" style={{ fontSize: 13 }}>{info.filename}</div></div>
        </div>
        {info.available && info.size_mb ? <span className="badge badge-stable">{info.size_mb} MB</span> : <span className="badge badge-off">Próximamente</span>}
      </div>

      {info.available ? (
        <a className="btn btn-accent btn-lg btn-block" href={info.url} download>
          <Icon name="download" size={18} /> Descargar {platform}
        </a>
      ) : (
        <button className="btn btn-lg btn-block" disabled title="El binario aún no está disponible en el servidor">
          <Icon name="download" size={18} /> No disponible aún
        </button>
      )}

      <div className="divider" />
      <div className="faint" style={{ fontWeight: 700, fontSize: 12, textTransform: 'uppercase', letterSpacing: '.4px', marginBottom: 10 }}>Instalación</div>
      <ol style={{ paddingLeft: 18, color: 'var(--text-dim)', fontSize: 14, lineHeight: 1.9 }}>
        {steps.map((s, i) => <li key={i}>{s}</li>)}
      </ol>
    </div>
  );
}

export default function Download() {
  const { data, loading, error, reload } = useFetch('/downloads');
  if (loading) return <Spinner />;
  if (error?.offline) return <OfflineScreen onRetry={reload} />;
  if (error) return <div className="empty">No se pudo cargar la información de descarga.</div>;

  return (
    <div style={{ maxWidth: 900 }}>
      <div className="page-head">
        <div>
          <h1>Descargar Zentrix App Hub</h1>
          <div className="muted">Instala la app madre una sola vez. Tus mini apps llegan solas, sin actualizar.</div>
        </div>
        <div className="row gap-sm">
          <span className="badge badge-beta">v{data.version}</span>
          <span className="faint" style={{ fontSize: 13 }}>Actualizado {data.updated_at}</span>
        </div>
      </div>

      <div className="grid-apps" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', marginBottom: 28 }}>
        <PlatformCard
          icon="🤖" platform="Android" info={data.android}
          steps={[
            'Descarga el archivo zentrix-app-hub.apk en tu teléfono.',
            'Abre el archivo. Si Android lo pide, permite "instalar apps de orígenes desconocidos".',
            'Confirma la instalación y abre Zentrix App Hub.',
            'Inicia sesión con tu cuenta autorizada.',
          ]}
        />
        <PlatformCard
          icon="" platform="Mac" info={data.mac}
          steps={[
            'Descarga el archivo zentrix-app-hub.dmg.',
            'Haz doble clic para abrir el DMG.',
            'Arrastra Zentrix App Hub a la carpeta Aplicaciones.',
            'Ábrela desde Launchpad e inicia sesión.',
          ]}
        />
      </div>

      <div className="card card-pad mb">
        <h3 className="mb">Novedades de esta versión</h3>
        <ul style={{ paddingLeft: 18, color: 'var(--text-dim)', lineHeight: 1.9 }}>
          {(data.changelog || []).map((c, i) => <li key={i}>{c}</li>)}
        </ul>
      </div>

      <div className="grid-apps" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))' }}>
        <div className="card card-pad">
          <h3 className="mb">Requisitos mínimos</h3>
          <p className="muted" style={{ lineHeight: 1.7 }}><strong>Android:</strong> {data.requirements?.android}</p>
          <p className="muted" style={{ lineHeight: 1.7, marginTop: 10 }}><strong>Mac:</strong> {data.requirements?.mac}</p>
        </div>
        <div className="card card-pad">
          <h3 className="mb">Soporte</h3>
          <p className="muted">¿Problemas para instalar? Escríbenos:</p>
          <a className="btn btn-ghost mt" href={`mailto:${data.support}`}><Icon name="link" size={16} /> {data.support}</a>
        </div>
      </div>
    </div>
  );
}
