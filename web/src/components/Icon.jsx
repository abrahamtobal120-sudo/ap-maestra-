// Set de iconos en línea (trazo, 24x24, currentColor) — estilo minimalista.
const P = {
  home: 'M3 10.5 12 3l9 7.5M5 9.5V21h14V9.5',
  grid: 'M3 3h7v7H3zM14 3h7v7h-7zM14 14h7v7h-7zM3 14h7v7H3z',
  star: 'M12 3l2.7 5.8 6.3.8-4.6 4.3 1.2 6.3L12 17.8 6.4 20.5l1.2-6.3L3 9.9l6.3-.8z',
  clock: 'M12 7v5l3 2M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z',
  folder: 'M3 7a2 2 0 0 1 2-2h4l2 2h6a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z',
  user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-3.5 3.6-6 8-6s8 2.5 8 6',
  download: 'M12 3v12m0 0 4-4m-4 4-4-4M4 21h16',
  settings: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-2.7 1.1V21a2 2 0 1 1-4 0v-.1a1.6 1.6 0 0 0-2.7-1.1l-.1.1A2 2 0 1 1 4 17l.1-.1a1.6 1.6 0 0 0-1.1-2.7H3a2 2 0 1 1 0-4h.1a1.6 1.6 0 0 0 1.1-2.7L4.1 7A2 2 0 1 1 7 4.2l.1.1a1.6 1.6 0 0 0 1.8.3H9a1.6 1.6 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.6 1.6 0 0 0 2.7 1.1l.1-.1A2 2 0 1 1 20 7l-.1.1a1.6 1.6 0 0 0-.3 1.8V9a1.6 1.6 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.6 1.6 0 0 0-1.5 1z',
  shield: 'M12 3l8 3v5c0 5-3.4 8.5-8 10-4.6-1.5-8-5-8-10V6z',
  apps: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',
  users: 'M16 18v-1a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v1M9 9a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM22 18v-1a4 4 0 0 0-3-3.8M16 2.2A3.5 3.5 0 0 1 16 9',
  rocket: 'M5 15c-1.5 1.3-2 5-2 5s3.7-.5 5-2c.7-.8.7-2 0-2.8a2 2 0 0 0-3 .8zM9 13l-2-2c1-4 4-8 11-8 0 7-4 10-8 11zM14 9.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z',
  terminal: 'M5 6l5 5-5 5M12 18h7M3 3h18v18H3z',
  bug: 'M9 8V6a3 3 0 1 1 6 0v2M5 13H2m3-4H3.5M5 17H3M19 13h3m-3-4h1.5M19 17h2M8 8h8a4 4 0 0 1 4 4v2a8 8 0 0 1-16 0v-2a4 4 0 0 1 4-4zM12 12v6',
  activity: 'M3 12h4l3 8 4-16 3 8h4',
  search: 'M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM21 21l-4.3-4.3',
  sun: 'M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM12 1v2M12 21v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M1 12h2M21 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4',
  moon: 'M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z',
  back: 'M19 12H5m0 0 7 7m-7-7 7-7',
  reload: 'M21 12a9 9 0 1 1-3-6.7L21 8M21 3v5h-5',
  fullscreen: 'M8 3H3v5M16 3h5v5M21 16v5h-5M3 16v5h5',
  flag: 'M5 21V4m0 0c3-2 6 2 9 0s4 0 4 0v9c-1 0-1-2-4 0s-6-2-9 0',
  plus: 'M12 5v14M5 12h14',
  edit: 'M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z',
  trash: 'M3 6h18M8 6V4h8v2m-1 0v14H9V6M5 6l1 14a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1l1-14',
  x: 'M18 6 6 18M6 6l12 12',
  check: 'M20 6 9 17l-5-5',
  menu: 'M3 12h18M3 6h18M3 18h18',
  logout: 'M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9',
  chevron: 'M9 18l6-6-6-6',
  wifi: 'M5 12.5a10 10 0 0 1 14 0M8.5 16a5 5 0 0 1 7 0M2 9a15 15 0 0 1 20 0M12 20h.01',
  tool: 'M14.7 6.3a4 4 0 0 0-5.2 5.2l-6.2 6.2a1.4 1.4 0 0 0 2 2l6.2-6.2a4 4 0 0 0 5.2-5.2l-2.5 2.5-2.1-.4-.4-2.1z',
  link: 'M10 13a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1.5 1.5M14 11a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1.5-1.5',
  upload: 'M12 16V4m0 0L8 8m4-4 4 4M4 20h16',
  clipboard: 'M9 4h6v3H9zM7 4H6a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2h-1',
};

export default function Icon({ name, size = 20, strokeWidth = 1.8, fill = 'none', className = '', style }) {
  const d = P[name] || P.grid;
  const solid = name === 'star' || name === 'shield';
  return (
    <svg
      width={size} height={size} viewBox="0 0 24 24" className={className} style={style}
      fill={solid && fill === 'none' ? 'currentColor' : fill}
      stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={d} />
    </svg>
  );
}
