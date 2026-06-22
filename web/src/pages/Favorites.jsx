import { useFetch } from '../hooks/useFetch';
import { useAuth } from '../context/AuthContext';
import AppCard from '../components/AppCard';
import { Spinner, EmptyState } from '../components/ui';
import OfflineScreen from '../components/OfflineScreen';

export default function Favorites() {
  const { data, loading, error, reload } = useFetch('/apps');
  const { isFavorite } = useAuth();

  if (loading) return <Spinner />;
  if (error?.offline) return <OfflineScreen onRetry={reload} />;

  const favs = (data?.apps || []).filter((a) => isFavorite(a.id));

  return (
    <div>
      <div className="page-head"><h1>Favoritos</h1></div>
      {favs.length === 0 ? (
        <EmptyState icon="★" title="Sin favoritos aún" hint="Toca la estrella de una app para guardarla aquí y abrirla más rápido." />
      ) : (
        <div className="grid-apps">{favs.map((a) => <AppCard key={a.id} app={a} />)}</div>
      )}
    </div>
  );
}
