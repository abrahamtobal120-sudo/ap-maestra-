import { useFetch } from '../hooks/useFetch';
import AppCard from '../components/AppCard';
import { Spinner, EmptyState } from '../components/ui';
import OfflineScreen from '../components/OfflineScreen';

export default function Recents() {
  const { data, loading, error, reload } = useFetch('/apps/catalog/sections');
  if (loading) return <Spinner />;
  if (error?.offline) return <OfflineScreen onRetry={reload} />;

  const recent = data?.recent || [];
  return (
    <div>
      <div className="page-head"><h1>Recientes</h1></div>
      {recent.length === 0 ? (
        <EmptyState icon="🕘" title="Nada reciente" hint="Las apps que abras aparecerán aquí para volver a ellas rápido." />
      ) : (
        <div className="grid-apps">{recent.map((a) => <AppCard key={a.id} app={a} />)}</div>
      )}
    </div>
  );
}
