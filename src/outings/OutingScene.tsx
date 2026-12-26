import type { OutingMode } from '../data/types';
import type { Conditions } from './conditions';

type Light = 'dia' | 'alba' | 'noche' | 'gris';
const SKY_COLORS: Record<Light, [string, string]> = {
  dia: ['#2b8cf0', '#bfe6ff'],
  alba: ['#5b3fa8', '#ff9d6b'],
  noche: ['#050f2c', '#1d3a7a'],
  gris: ['#5d7590', '#b9c8d6'],
};
const SEA_COLORS: Record<Light, [string, string]> = {
  dia: ['#1b7fd6', '#0b3f8f'],
  alba: ['#7a4fa0', '#1c2f72'],
  noche: ['#0e2a60', '#06163a'],
  gris: ['#4d6b87', '#23405f'],
};

function lightFor(c: Conditions, startedAt: string): Light {
  if (c.sky === 'noche') return 'noche';
  if (c.sky === 'cubierto' || c.sky === 'lluvia' || c.sky === 'niebla') return 'gris';
  const h = new Date(startedAt).getHours();
  if (h < 6 || h >= 22) return 'noche';
  return h < 9 || h >= 19 ? 'alba' : 'dia';
}

function wave(y: number, amp: number): string {
  let d = `M-40 ${y}`;
  for (let x = -40; x < 440; x += 40) d += ` q10 ${-amp} 20 0 t20 0`;
  return `${d} V230 H-40 z`;
}

/** Dibujo de cómo fue el día: el cielo, el agua y dónde se pescaba salen de los datos de la jornada. Decorativo. */
export function OutingScene({ mode, conditions: c, startedAt, className = '' }: { mode: OutingMode; conditions: Conditions; startedAt: string; className?: string }) {
  const light = lightFor(c, startedAt);
  const [skyTop, skyLow] = SKY_COLORS[light];
  const [seaTop, seaLow] = SEA_COLORS[light];
  const amp = { plato: 1, rizada: 5, movida: 10, brava: 17, turbia: 6 }[c.water ?? 'rizada'];
  const muddy = c.water === 'turbia';
  const id = `s-${light}`;
  const clouds = c.sky === 'nubes' || light === 'gris';
  const inland = mode === 'embalse' || mode === 'rio';
  const ink = light === 'noche' ? '#020817' : '#0a1f45';

  return (
    <svg className={`scene ${className}`} viewBox="0 0 400 220" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={id} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor={skyTop} /><stop offset="1" stopColor={skyLow} /></linearGradient>
      </defs>
      <rect width="400" height="150" fill={`url(#${id})`} />
      {light === 'noche' && (
        <g fill="#fff">
          <path d="M300 30a24 24 0 1020 36 19 19 0 01-20-36z" fill="#fdf3c4" />
          {[[40, 30], [90, 62], [150, 24], [210, 52], [255, 22], [360, 24], [30, 88]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="1.6" />)}
        </g>
      )}
      {light === 'dia' && <circle cx="305" cy="48" r="24" fill="#ffe36e" />}
      {light === 'alba' && <circle cx="280" cy="122" r="34" fill="#ffd27a" />}
      {clouds && (
        <g fill="#fff" opacity={light === 'gris' ? 0.65 : 0.92}>
          <path d="M60 66a18 18 0 0130-14 24 24 0 0144 6 15 15 0 012 30H72a16 16 0 01-12-22z" />
          <path d="M228 48a14 14 0 0124-10 19 19 0 0135 5 12 12 0 011 24h-52a12 12 0 01-8-19z" />
        </g>
      )}
      {inland && <path d="M0 138 60 92l48 30 62-52 70 58 54-34 106 44v24H0z" fill={ink} opacity="0.55" />}
      <path d={wave(134, amp * 0.6)} fill={muddy ? '#7d8a5a' : seaTop} />
      {mode === 'barco' && <g fill={ink}><path d="M150 134h104l-16 24h-74z" /><path d="M186 134v-26h30l10 26z" /><path d="M160 134 118 88" stroke={ink} strokeWidth="3" /></g>}
      <path d={wave(158, amp)} fill={muddy ? '#66734a' : seaLow} opacity="0.92" />
      {mode !== 'barco' && (
        <g>
          <path d="M-10 230V186q90-22 190 4 60 16 120 40z" fill={inland ? '#1c5a3d' : light === 'noche' ? '#6d6249' : '#f0cf8e'} />
          <path d="M92 196 168 62q4-7 10-2" fill="none" stroke={ink} strokeWidth="4" strokeLinecap="round" />
          <path d="M178 60q70 40 96 104" fill="none" stroke="#fff" strokeWidth="1.2" />
          <circle cx="274" cy="166" r="5" fill="#ff7f50" stroke="#fff" strokeWidth="1.5" />
        </g>
      )}
      {c.sky === 'lluvia' && <path d={Array.from({ length: 26 }, (_, i) => `M${(i * 67) % 400} ${(i * 41) % 190}l-7 18`).join('')} stroke="#e6f3ff" strokeWidth="2" strokeLinecap="round" opacity="0.8" />}
      {c.sky === 'niebla' && <g fill="#e7eef4" opacity="0.5"><rect y="84" width="400" height="16" rx="8" /><rect x="-30" y="112" width="330" height="18" rx="9" /><rect x="90" y="142" width="340" height="14" rx="7" /></g>}
    </svg>
  );
}
