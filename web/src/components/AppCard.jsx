import { useNavigate } from 'react-router-dom';
import AppIcon from './AppIcon';
import Icon from './Icon';
import { StatusBadge } from './ui';
import { useAuth } from '../context/AuthContext';

export default function AppCard({ app }) {
  const navigate = useNavigate();
  const { isFavorite, toggleFavorite } = useAuth();
  const fav = isFavorite(app.id);

  const open = () => navigate(`/app/${app.slug}`);

  return (
    <div className="app-card" onClick={open}>
      <button
        className={`star ${fav ? 'on' : ''}`}
        title={fav ? 'Quitar de favoritos' : 'Agregar a favoritos'}
        onClick={(e) => { e.stopPropagation(); toggleFavorite(app.id, !fav); }}
      >
        <Icon name="star" size={18} fill={fav ? 'currentColor' : 'none'} />
      </button>

      <div className="row" style={{ gap: 13 }}>
        <AppIcon app={app} />
        <div style={{ minWidth: 0 }}>
          <div className="cat">{app.category}</div>
          <h3 style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{app.name}</h3>
        </div>
      </div>

      <div className="app-card-body">
        <p className="desc">{app.description || 'Sin descripción.'}</p>
      </div>

      <div className="app-card-foot">
        <StatusBadge status={app.status} active={app.active} />
        <button className="btn btn-primary btn-sm" onClick={(e) => { e.stopPropagation(); open(); }}>
          Abrir <Icon name="chevron" size={15} />
        </button>
      </div>
    </div>
  );
}
