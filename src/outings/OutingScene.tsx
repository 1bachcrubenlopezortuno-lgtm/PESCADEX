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

/** Pescador de pie con la caña en la mano: en spinning y en río se lanza y se recoge sin parar. */
function Angler({ x, y, ink, river = false }: { x: number; y: number; ink: string; river?: boolean }) {
  return (
    <g transform={`translate(${x} ${y})`} fill="none" stroke={ink} strokeLinecap="round" strokeLinejoin="round">
      <path d="M-9 54 -4 20 8 54" strokeWidth="9" />
      <path d="M-4 22 0 -8" strokeWidth="15" />
      <path d="M2 -8 20 6 32 -2" strokeWidth="6" />
      <circle cx="3" cy="-28" r="9" fill={ink} strokeWidth="2" />
      <path d="M-9 -32h26" strokeWidth="5" />
      <path d="M22 10Q48 -40 88 -62" strokeWidth="4" />
      {river
        ? <path d="M88 -62C60 -110 10 -96 -30 -78S-100 -60 -110 -20" stroke="#fff" strokeWidth="1.8" />
        : <path d="M88 -62Q104 -20 104 16" stroke="#fff" strokeWidth="1.6" />}
    </g>
  );
}

/** Orilla y equipo de cada modalidad, para reconocerla de un vistazo. */
function Shore({ mode, ink, night }: { mode: OutingMode; ink: string; night: boolean }) {
  const sand = night ? '#6d6249' : '#f0cf8e';
  if (mode === 'surfcasting') {
    return (
      <g strokeLinecap="round" fill="none">
        <path d="M-10 230V186q90-22 190 4 60 16 160 40z" fill={sand} />
        <path d="M142 176 204 28M186 186 248 44" stroke={ink} strokeWidth="4" />
        <path d="M204 28Q300 70 390 128M248 44Q320 84 400 140" stroke="#fff" strokeWidth="1.4" />
        <path d="M134 212 150 160M178 220 194 170" stroke="#ff7f50" strokeWidth="9" />
      </g>
    );
  }
  if (mode === 'spinning') {
    return (
      <g>
        <Angler x={150} y={140} ink={ink} />
        <path d="M-10 230v-34l40-12 34 8 40-10 50 6 46 4 34 38z" fill={night ? '#27313f' : '#5b6b7c'} />
        <path d="M242 172q12-16 24 0M236 164l-8-10M272 164l8-10" fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M240 152q14-13 28 0-14 13-28 0zm28 0 10-7v14z" fill="#ff7f50" stroke="#fff" strokeWidth="1.5" />
      </g>
    );
  }
  if (mode === 'embalse') {
    return (
      <g strokeLinecap="round" fill="none">
        <path d="M-10 230v-30q120-24 230 2 40 12 70 28z" fill="#1c5a3d" />
        <path d="M118 212v-34M176 210v-40" stroke="#ff7f50" strokeWidth="5" />
        <path d="M100 186 256 138" stroke={ink} strokeWidth="5" />
        <path d="M256 138Q270 160 276 168" stroke="#fff" strokeWidth="1.4" />
        <path d="M277 154v22" stroke="#fff" strokeWidth="3" /><circle cx="277" cy="170" r="6" fill="#ff7f50" />
        <path d="M62 214v-60M76 216v-74M90 214v-52" stroke="#2f8f5b" strokeWidth="4" /><path d="M62 154v-14M76 142v-16M90 162v-14" stroke="#8a5a2b" strokeWidth="8" />
      </g>
    );
  }
  if (mode === 'rio') {
    return <g fill="#1c5a3d"><path d="M-10 230v-60q40 6 60 26 20 22 60 34z" /><path d="M410 230v-66q-46 10-66 30-20 24-54 36z" /></g>;
  }
  return (
    <g>
      <path d="M-10 230V186q90-22 190 4 60 16 120 40z" fill={sand} />
      <path d="M92 196 168 62q4-7 10-2" fill="none" stroke={ink} strokeWidth="4" strokeLinecap="round" />
      <path d="M178 60q70 40 96 104" fill="none" stroke="#fff" strokeWidth="1.2" />
      <circle cx="274" cy="166" r="5" fill="#ff7f50" stroke="#fff" strokeWidth="1.5" />
    </g>
  );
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
      {mode === 'rio' && <Angler x={186} y={150} ink={ink} river />}
      {mode === 'rio' && <path d={wave(188, amp * 0.7)} fill={muddy ? '#5a6641' : seaLow} />}
      {mode !== 'barco' && <Shore mode={mode} ink={ink} night={light === 'noche'} />}
      {c.sky === 'lluvia' && <path d={Array.from({ length: 26 }, (_, i) => `M${(i * 67) % 400} ${(i * 41) % 190}l-7 18`).join('')} stroke="#e6f3ff" strokeWidth="2" strokeLinecap="round" opacity="0.8" />}
      {c.sky === 'niebla' && <g fill="#e7eef4" opacity="0.5"><rect y="84" width="400" height="16" rx="8" /><rect x="-30" y="112" width="330" height="18" rx="9" /><rect x="90" y="142" width="340" height="14" rx="7" /></g>}
    </svg>
  );
}
