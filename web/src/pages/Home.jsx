import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useFetch } from '../hooks/useFetch';
import { useAuth } from '../context/AuthContext';
import AppCard from '../components/AppCard';
import Icon from '../components/Icon';
import { Spinner, EmptyState } from '../components/ui';
import OfflineScreen from '../components/OfflineScreen';

function Section({ title, subtitle, apps, onMore }) {
  if (!apps?.length) return null;
  return (
    <div className="section">
      <div className="section-head">
        <div>
          <h2>{title}</h2>
          {subtitle && <div className="faint" style={{ fontSize: 13 }}>{subtitle}</div>}
        </div>
        {onMore && <button className="btn btn-ghost btn-sm" onClick={onMore}>Ver todo</button>}
      </div>
      <div className="grid-apps">{apps.map((a) => <AppCard key={a.id} app={a} />)}</div>
    </div>
  );
}

export default function Home() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { data, loading, error, reload } = useFetch('/apps/catalog/sections');
  const [q, setQ] = useState('');

  const greeting = useMemo(() => {
    const h = new Date().getHours();
    return h < 12 ? 'Buenos días' : h < 19 ? 'Buenas tardes' : 'Buenas noches';
  }, []);

  if (loading) return <Spinner label="Cargando tu catálogo..." />;
  if (error?.offline) return <OfflineScreen onRetry={reload} />;
  if (error) return <EmptyState icon="⚠" title="No se pudo cargar" hint={error.message} action={<button className="btn btn-primary" onClick={reload}>Reintentar</button>} />;

  const { featured = [], recent = [], favorites = [], all = [], categories = [] } = data;
  const term = q.trim().toLowerCase();
  const results = term
    ? all.filter((a) => `${a.name} ${a.description} ${a.category}`.toLowerCase().includes(term))
    : null;

  return (
    <div>
      <div className="page-head">
        <div>
          <div className="faint" style={{ fontWeight: 600 }}>{greeting},</div>
          <h1 className="title-xl">{user?.display_name?.split(' ')[0] || 'Bienvenido'}</h1>
        </div>
      </div>

      <div className="search-bar mb" style={{ maxWidth: 520 }}>
        <Icon name="search" size={18} className="faint" />
        <input placeholder="Buscar apps por nombre, categoría..." value={q} onChange={(e) => setQ(e.target.value)} />
        {q && <button className="btn btn-icon btn-ghost btn-sm" onClick={() => setQ('')}><Icon name="x" size={16} /></button>}
      </div>

      {results ? (
        results.length ? (
          <Section title={`Resultados (${results.length})`} apps={results} />
        ) : (
          <EmptyState icon="🔍" title="Sin resultados" hint={`No encontramos apps para "${q}".`} />
        )
      ) : all.length === 0 ? (
        <EmptyState icon="✦" title="Aún no tienes apps" hint="Cuando el administrador publique mini apps y te dé acceso, aparecerán aquí." />
      ) : (
        <>
          {categories.length > 1 && (
            <div className="chips mb">
              {categories.map((c) => (
                <span key={c.name} className="chip" onClick={() => navigate(`/categories?c=${encodeURIComponent(c.name)}`)}>
                  {c.name} <span className="faint">· {c.count}</span>
                </span>
              ))}
            </div>
          )}
          <Section title="Destacadas" subtitle="Seleccionadas para ti" apps={featured} />
          <Section title="Recientes" subtitle="Lo último que abriste" apps={recent.slice(0, 8)} onMore={() => navigate('/recents')} />
          <Section title="Favoritas" apps={favorites.slice(0, 8)} onMore={() => navigate('/favorites')} />
          <Section title="Todas las apps" apps={all} onMore={() => navigate('/catalog')} />
        </>
      )}
    </div>
  );
}
