// Iconos de interfaz (trazos simples a 24 px, decorativos: el texto o aria-label va en el botón)
const base = { width: 24, height: 24, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true } as const;

export const IconStar = ({ filled }: { filled?: boolean }) => (
  <svg {...base} fill={filled ? 'currentColor' : 'none'}><path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.8l-5.2 2.8 1-5.8-4.3-4.1 5.9-.8z" /></svg>
);
export const IconShare = () => (
  <svg {...base}><path d="M12 3v12M7 8l5-5 5 5M5 13v7h14v-7" /></svg>
);
export const IconPlus = () => <svg {...base}><path d="M12 5v14M5 12h14" /></svg>;
export const IconMinus = () => <svg {...base}><path d="M5 12h14" /></svg>;
export const IconFit = () => <svg {...base}><path d="M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7-7" /></svg>;
export const IconPieces = () => (
  <svg {...base}><rect x="3" y="7" width="18" height="10" rx="1.5" /><path d="M3 12h18" strokeDasharray="2.5 2.5" strokeWidth="1.5" /></svg>
);
export const IconCircuits = () => <svg {...base}><rect x="3" y="6.5" width="18" height="11" rx="5.5" strokeWidth="2.2" /></svg>;
export const IconBuild = () => <svg {...base}><path d="M3 19h5v-5h5V9h5V4" strokeWidth="2.2" /></svg>;
export const IconChevron = ({ dir = 'down' }: { dir?: 'down' | 'left' | 'right' | 'up' }) => {
  const r = { down: 0, left: 90, up: 180, right: 270 }[dir];
  return <svg {...base} width={16} height={16} style={{ transform: `rotate(${r}deg)` }}><path d="M6 9l6 6 6-6" /></svg>;
};
export const IconCheck = () => <svg {...base}><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>;
