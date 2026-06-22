import { useMemo, useState } from 'react';
import { useFetch } from '../hooks/useFetch';
import AppCard from '../components/AppCard';
import Icon from '../components/Icon';
import { Spinner, EmptyState } from '../components/ui';
import OfflineScreen from '../components/OfflineScreen';

export default function Catalog() {
  const { data, loading, error, reload } = useFetch('/apps');
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('Todas');

  const apps = data?.apps || [];
  const categories = useMemo(() => ['Todas', ...Array.from(new Set(apps.map((a) => a.category)))], [apps]);

  if (loading) return <Spinner />;
  if (error?.offline) return <OfflineScreen onRetry={reload} />;
  if (error) return <EmptyState icon="⚠" title="No se pudo cargar" hint={error.message} action={<button className="btn btn-primary" onClick={reload}>Reintentar</button>} />;

  const term = q.trim().toLowerCase();
  const filtered = apps.filter((a) =>
    (cat === 'Todas' || a.category === cat) &&
    (!term || `${a.name} ${a.description} ${a.category}`.toLowerCase().includes(term))
  );

  return (
    <div>
      <div className="page-head">
        <h1>Catálogo de apps</h1>
        <div className="search-bar" style={{ maxWidth: 360 }}>
          <Icon name="search" size={18} className="faint" />
          <input placeholder="Buscar..." value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
      </div>

      <div className="chips mb">
        {categories.map((c) => (
          <span key={c} className={`chip ${cat === c ? 'active' : ''}`} onClick={() => setCat(c)}>{c}</span>
        ))}
      </div>

      {filtered.length === 0 ? (
        <EmptyState icon="🔍" title="Sin resultados" hint="Prueba con otra búsqueda o categoría." />
      ) : (
        <div className="grid-apps">{filtered.map((a) => <AppCard key={a.id} app={a} />)}</div>
      )}
    </div>
  );
}
