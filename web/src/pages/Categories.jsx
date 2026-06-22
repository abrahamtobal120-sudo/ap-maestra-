import { useMemo, useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useFetch } from '../hooks/useFetch';
import AppCard from '../components/AppCard';
import { Spinner, EmptyState } from '../components/ui';
import OfflineScreen from '../components/OfflineScreen';

export default function Categories() {
  const { data, loading, error, reload } = useFetch('/apps');
  const [params, setParams] = useSearchParams();
  const [active, setActive] = useState(params.get('c') || null);

  useEffect(() => { setActive(params.get('c') || null); }, [params]);

  const grouped = useMemo(() => {
    const g = {};
    for (const a of data?.apps || []) (g[a.category] ||= []).push(a);
    return g;
  }, [data]);

  if (loading) return <Spinner />;
  if (error?.offline) return <OfflineScreen onRetry={reload} />;

  const cats = Object.keys(grouped).sort();
  const select = (c) => { setActive(c); c ? setParams({ c }) : setParams({}); };

  return (
    <div>
      <div className="page-head"><h1>Categorías</h1></div>
      <div className="chips mb">
        <span className={`chip ${!active ? 'active' : ''}`} onClick={() => select(null)}>Todas</span>
        {cats.map((c) => (
          <span key={c} className={`chip ${active === c ? 'active' : ''}`} onClick={() => select(c)}>
            {c} <span className="faint">· {grouped[c].length}</span>
          </span>
        ))}
      </div>

      {cats.length === 0 ? (
        <EmptyState icon="📁" title="Sin categorías" hint="Aún no hay apps disponibles." />
      ) : (
        (active ? [active] : cats).map((c) => (
          <div className="section" key={c}>
            <div className="section-head"><h2>{c}</h2><span className="faint">{grouped[c]?.length || 0} apps</span></div>
            <div className="grid-apps">{(grouped[c] || []).map((a) => <AppCard key={a.id} app={a} />)}</div>
          </div>
        ))
      )}
    </div>
  );
}
