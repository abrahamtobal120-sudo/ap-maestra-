import Icon from './Icon';

export default function OfflineScreen({ onRetry }) {
  return (
    <div className="empty" style={{ padding: '80px 20px' }}>
      <div style={{ width: 84, height: 84, borderRadius: 24, margin: '0 auto 20px',
        display: 'grid', placeItems: 'center', background: 'var(--surface-2)', color: 'var(--text-faint)' }}>
        <Icon name="wifi" size={40} />
      </div>
      <h2>Sin conexión</h2>
      <p className="muted" style={{ maxWidth: 360, margin: '8px auto 20px' }}>
        No pudimos conectar con Zentrix App Hub. Revisa tu conexión a internet e inténtalo de nuevo.
      </p>
      {onRetry && <button className="btn btn-primary" onClick={onRetry}><Icon name="reload" size={16} /> Reintentar</button>}
    </div>
  );
}
