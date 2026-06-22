// Tile de icono de una app: imagen si existe, si no un gradiente con la inicial.
const GRADIENTS = [
  ['#1E5BFF', '#0A1F44'],
  ['#6C5CE7', '#341f6e'],
  ['#00B894', '#055c46'],
  ['#0984E3', '#06324f'],
  ['#E17055', '#7a2f1d'],
  ['#E84393', '#6e123f'],
  ['#F0932B', '#7a4205'],
  ['#0A1F44', '#1E5BFF'],
];

const pick = (key = '') => {
  let h = 0;
  for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) % GRADIENTS.length;
  return GRADIENTS[h];
};

export default function AppIcon({ app = {}, size = 'md' }) {
  const cls = size === 'lg' ? 'app-icon app-icon-lg' : size === 'sm' ? 'app-icon app-icon-sm' : 'app-icon';
  const [a, b] = pick(app.slug || app.name || '');
  const initial = (app.name || '?').trim()[0]?.toUpperCase() || '?';
  return (
    <div className={cls} style={{ background: app.icon_url ? 'var(--surface-2)' : `linear-gradient(135deg, ${a}, ${b})` }}>
      {app.icon_url ? <img src={app.icon_url} alt={app.name} /> : initial}
    </div>
  );
}
