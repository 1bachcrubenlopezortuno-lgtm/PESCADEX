import type { ReactNode } from 'react';

/*
 * Dibujos de los nudos. Coral: el cabo con el que se trabaja. Claro: el hilo principal. Azul: el segundo hilo.
 * Lo que se pinta después queda por encima; el borde oscuro de cada hilo marca quién cruza sobre quién.
 */
const MAIN = 'var(--text)';
const TAG = 'var(--accent)';
const OTHER = 'var(--r-rara)';

function Rope({ d, c = MAIN, double = false }: { d: string; c?: string; double?: boolean }) {
  const w = double ? 11 : 5;
  return (
    <g fill="none">
      <path d={d} stroke="var(--bg)" strokeWidth={w + 5} />
      <path d={d} stroke={c} strokeWidth={w} strokeLinecap={double ? 'butt' : 'round'} />
      {double && <path d={d} stroke="var(--bg)" strokeWidth={4} />}
    </g>
  );
}

/** Vueltas alrededor de un hilo: la parte de detrás y la de delante se pintan por separado. */
function Coil({ from, to, y, h, n, side, c = TAG }: { from: number; to: number; y: number; h: number; n: number; side: 'back' | 'front'; c?: string }) {
  const p = (to - from) / n;
  return (
    <>
      {Array.from({ length: n }, (_, i) => {
        const x = from + p * i;
        const mid = x + p / 2;
        const d = side === 'front'
          ? `M${x} ${y + h} C${x} ${y + h / 3} ${mid} ${y - h / 3} ${mid} ${y - h}`
          : `M${mid} ${y - h} C${mid} ${y - h / 3} ${x + p} ${y + h / 3} ${x + p} ${y + h}`;
        return <Rope key={i} d={d} c={c} />;
      })}
    </>
  );
}

/** Nudo ya apretado: vueltas juntas. */
function Barrel({ from, to, y, h = 11, c = TAG }: { from: number; to: number; y: number; h?: number; c?: string }) {
  const n = Math.round((to - from) / 8);
  const p = (to - from) / n;
  return <>{Array.from({ length: n }, (_, i) => <Rope key={i} c={c} d={`M${from + p * i} ${y + h} L${from + p * i + 5} ${y - h}`} />)}</>;
}

const METAL = { fill: 'none', stroke: 'var(--muted)', strokeWidth: 6, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;

/** Anzuelo tumbado: la anilla a la izquierda, en (x, y). */
const HookRight = ({ x, y }: { x: number; y: number }) => (
  <g {...METAL}>
    <circle cx={x} cy={y} r={10} />
    <path d={`M${x + 11} ${y} H${x + 50} a17 17 0 0 1 0 34 h-10 l7 -7`} />
  </g>
);

/** Anzuelo colgando: la anilla arriba, en (x, y). */
const HookDown = ({ x, y, r = 10 }: { x: number; y: number; r?: number }) => (
  <g {...METAL}>
    <circle cx={x} cy={y} r={r} />
    <path d={`M${x} ${y + r + 1} V${y + 46} a15 15 0 0 0 30 0 v-10 l-7 7`} />
  </g>
);

/** Media anilla por delante del hilo: así se ve que la atraviesa. */
const RingFront = ({ x, y, r }: { x: number; y: number; r: number }) => <path d={`M${x} ${y - r} a${r} ${r} 0 0 1 0 ${2 * r}`} {...METAL} />;

const Lure = ({ x, y }: { x: number; y: number }) => (
  <g>
    <circle cx={x} cy={y} r={9} {...METAL} strokeWidth={5} />
    <path d={`M${x + 10} ${y} c12 -20 40 -18 54 0 c-14 18 -42 20 -54 0z`} fill="var(--muted)" />
    <circle cx={x + 25} cy={y - 4} r={3} fill="var(--bg)" />
  </g>
);

const Art = ({ children, h = 150 }: { children: ReactNode; h?: number }) => (
  <svg className="knot-art" viewBox={`0 0 300 ${h}`} aria-hidden="true" focusable="false">{children}</svg>
);

/** Nudo simple flojo, con la salida hacia la derecha. */
const Overhand = ({ double = false, c = MAIN, out }: { double?: boolean; c?: string; out: string }) => (
  <>
    <Rope double={double} c={c} d="M106 100 C122 100 128 88 128 70 L128 52" />
    <Rope double={double} c={c} d="M0 70 L140 70 C188 70 186 16 135 16 C102 16 86 34 86 58" />
    <Rope double={double} c={c} d="M86 50 L86 72 C86 92 94 100 110 100" />
    <Rope double={double} c={c} d={`M128 58 C128 42 146 42 170 42 ${out}`} />
  </>
);

const ClinchTurns = ({ children }: { children?: ReactNode }) => (
  <>
    <Rope c={TAG} d="M225 65 C240 90 214 88 200 80" />
    <HookRight x={225} y={65} />
    <Coil side="back" from={196} to={96} y={65} h={15} n={5} />
    <Rope d="M0 65 H224" />
    <Coil side="front" from={196} to={96} y={65} h={15} n={5} />
    {children}
  </>
);

const UniLoop = () => (
  <>
    <Rope c={TAG} d="M225 58 C232 76 222 74 200 74 H92 C58 74 58 116 92 116 H196" />
    <HookRight x={225} y={58} />
    <Rope d="M0 54 H200 L224 58" />
  </>
);

export const KNOT_ART: Record<string, ReactNode[]> = {
  palomar: [
    <Art key={1}>
      <HookDown x={150} y={50} r={17} />
      <Rope double d="M0 50 H222" />
      <RingFront x={150} y={50} r={17} />
      <Rope c={TAG} d="M220 46 C262 28 262 72 220 54" />
    </Art>,
    <Art key={2} h={190}>
      <HookDown x={135} y={109} r={17} />
      <g transform="translate(0 125) scale(1 -1)"><Overhand double out="L222 42" /></g>
      <RingFront x={135} y={109} r={17} />
      <Rope c={TAG} d="M220 79 C262 60 262 106 220 87" />
    </Art>,
    <Art key={3} h={190}>
      <Rope double d="M0 40 H140" />
      <Rope c={TAG} d="M140 48 C40 60 60 172 150 172 C240 172 262 60 162 48" />
      <Barrel from={134} to={166} y={42} h={14} c={MAIN} />
      <HookDown x={150} y={72} />
    </Art>,
    <Art key={4}>
      <Rope d="M0 50 H150" />
      <Rope c={TAG} d="M150 42 L112 26" />
      <HookRight x={190} y={50} />
      <Barrel from={146} to={182} y={50} c={MAIN} />
    </Art>,
  ],
  'clinch-mejorado': [
    <Art key={1}><ClinchTurns><Rope c={TAG} d="M96 80 C94 96 80 104 62 108" /></ClinchTurns></Art>,
    <Art key={2}>
      <Rope c={TAG} d="M208 40 V112" />
      <ClinchTurns><Rope c={TAG} d="M96 80 C70 96 62 22 100 20 H190 C204 20 208 30 208 50" /></ClinchTurns>
    </Art>,
    <Art key={3}>
      <Rope c={TAG} d="M208 40 V96 C208 122 166 122 166 96 V44" />
      <ClinchTurns>
        <Rope c={TAG} d="M96 80 C70 96 62 22 100 20 H190 C204 20 208 30 208 50" />
        <Rope c={TAG} d="M166 44 V4" />
      </ClinchTurns>
    </Art>,
    <Art key={4}>
      <Rope c={TAG} d="M180 56 L166 32" />
      <HookRight x={225} y={65} />
      <Rope d="M0 65 H180" />
      <Barrel from={174} to={214} y={65} />
    </Art>,
  ],
  uni: [
    <Art key={1}><UniLoop /></Art>,
    <Art key={2}>
      <Coil side="back" from={186} to={106} y={64} h={24} n={5} />
      <UniLoop />
      <Rope c={TAG} d="M192 116 C212 116 198 88 186 88" />
      <Coil side="front" from={186} to={106} y={64} h={24} n={5} />
      <Rope c={TAG} d="M106 88 L98 98" />
    </Art>,
    <Art key={3}>
      <Rope c={TAG} d="M225 58 C232 76 222 74 200 74 H140" />
      <HookRight x={225} y={58} />
      <Rope c={TAG} d="M106 72 L70 100" />
      <Rope d="M0 54 H200 L224 58" />
      <Barrel from={104} to={150} y={64} h={18} />
    </Art>,
    <Art key={4}>
      <Rope c={TAG} d="M172 68 L152 88" />
      <HookRight x={225} y={58} />
      <Rope d="M0 58 H180" />
      <Barrel from={170} to={214} y={58} h={14} />
    </Art>,
  ],
  'nudo-pata': [
    <Art key={1}>
      <Rope c={TAG} d="M62 60 H176 C214 62 212 108 176 108 H92" />
      <g {...METAL}><circle cx={62} cy={48} r={10} /><path d="M73 48 H236 a19 19 0 0 1 0 40 h-12 l7 -7" /></g>
      <Rope d="M0 36 L60 46" />
    </Art>,
    <Art key={2}>
      <Coil side="back" from={98} to={182} y={54} h={22} n={6} />
      <Rope c={TAG} d="M62 60 H176 C214 62 212 108 176 108 H112 C98 108 98 92 98 76" />
      <g {...METAL}><circle cx={62} cy={48} r={10} /><path d="M73 48 H236 a19 19 0 0 1 0 40 h-12 l7 -7" /></g>
      <Rope d="M0 36 L60 46" />
      <Coil side="front" from={98} to={182} y={54} h={22} n={6} />
      <Rope c={TAG} d="M182 76 L178 92" />
    </Art>,
    <Art key={3}>
      <g {...METAL}><circle cx={62} cy={48} r={10} /><path d="M73 48 H236 a19 19 0 0 1 0 40 h-12 l7 -7" /></g>
      <Rope d="M0 36 L62 48 L90 52" />
      <Rope c={TAG} d="M134 58 L154 74" />
      <Barrel from={84} to={136} y={48} h={13} />
    </Art>,
  ],
  'gaza-cirujano': [
    <Art key={1}><Rope d="M0 56 H226" /><Rope c={TAG} d="M226 56 C268 56 268 92 226 92 H70" /></Art>,
    <Art key={2}><Overhand double out="L206 42" /><Rope c={TAG} d="M204 38 C262 14 262 72 204 46" /></Art>,
    <Art key={3}>
      <Rope double d="M106 116 C122 116 128 104 128 86 L128 64" />
      <Rope double d="M152 14 C160 26 160 40 158 60" />
      <Rope double d="M0 86 H148 C206 86 200 32 146 32 C104 32 86 48 86 74" />
      <Rope double d="M86 66 V88 C86 108 94 116 110 116" />
      <Rope double d="M128 70 C128 40 126 10 142 10 C150 10 154 14 156 22" />
      <Rope double d="M158 54 C160 66 176 60 214 60" />
      <Rope c={TAG} d="M212 56 C268 32 268 90 212 64" />
    </Art>,
    <Art key={4}>
      <Rope d="M0 62 H140" /><Rope c={TAG} d="M140 68 L104 84" />
      <Rope c={TAG} d="M160 58 C264 16 264 112 160 68" />
      <Barrel from={130} to={168} y={63} h={13} c={MAIN} />
    </Art>,
  ],
  'lazo-fijo': [
    <Art key={1}><Lure x={226} y={60} /><Overhand out="C196 42 210 52 226 60" /></Art>,
    <Art key={2}>
      <Rope c={TAG} d="M104 31 C70 31 54 34 30 42" />
      <Lure x={226} y={60} />
      <Overhand out="C196 42 210 52 226 60" />
      <Rope c={TAG} d="M226 60 C222 16 196 30 164 31 H104" />
    </Art>,
    <Art key={3} h={160}>
      <Rope c={TAG} d="M104 31 C62 31 78 60 74 83" />
      <Coil side="back" from={74} to={14} y={70} h={13} n={4} />
      <Rope c={TAG} d="M14 83 C14 150 152 150 152 96 V60" />
      <Lure x={226} y={60} />
      <Overhand out="C196 42 210 52 226 60" />
      <Rope c={TAG} d="M226 60 C222 16 196 30 164 31 H104" />
      <Coil side="front" from={74} to={14} y={70} h={13} n={4} />
      <Rope c={TAG} d="M152 60 V4" />
    </Art>,
    <Art key={4}>
      <Rope d="M0 60 H130" />
      <Rope c={TAG} d="M166 54 C230 28 236 50 226 60 C236 74 220 92 166 66" />
      <Lure x={226} y={60} />
      <Barrel from={116} to={166} y={60} h={12} />
      <Rope c={TAG} d="M168 52 L182 32" />
    </Art>,
  ],
  'doble-uni': [
    <Art key={1}><Rope d="M0 60 H224" /><Rope c={OTHER} d="M300 84 H76" /></Art>,
    <Art key={2}>
      <Coil side="back" from={226} to={166} y={64} h={24} n={4} c={TAG} />
      <Rope c={OTHER} d="M300 72 H40" />
      <Rope d="M0 56 H232" />
      <Rope c={TAG} d="M232 56 C270 56 270 118 232 118 H164 C140 118 150 88 166 88" />
      <Coil side="front" from={226} to={166} y={64} h={24} n={4} c={TAG} />
      <Rope c={TAG} d="M226 88 L232 102" />
    </Art>,
    <Art key={3}>
      <Rope c={OTHER} d="M300 72 H70" />
      <Rope d="M0 56 H230" />
      <Rope c={TAG} d="M232 72 L254 94" /><Rope c={OTHER} d="M68 56 L46 34" />
      <Barrel from={196} to={234} y={64} h={18} c={MAIN} /><Barrel from={66} to={104} y={64} h={18} c={OTHER} />
    </Art>,
    <Art key={4}>
      <Rope d="M0 64 H150" /><Rope c={OTHER} d="M150 64 H300" />
      <Rope c={TAG} d="M186 70 L198 88" /><Rope c={OTHER} d="M112 58 L102 40" />
      <Barrel from={112} to={148} y={64} h={14} c={OTHER} /><Barrel from={152} to={188} y={64} h={14} c={MAIN} />
    </Art>,
  ],
  albright: [
    <Art key={1}>
      <Rope c={OTHER} d="M300 44 H110 C70 44 70 100 110 100 H226" />
      <Rope d="M0 72 H150" /><Rope c={TAG} d="M150 72 H214" />
      <Rope c={OTHER} d="M81 62 C79 68 79 76 81 82" />
    </Art>,
    <Art key={2}>
      <Coil side="back" from={218} to={128} y={72} h={34} n={6} />
      <Rope c={OTHER} d="M300 56 H110 C76 56 76 88 110 88 H250" />
      <Rope d="M0 72 H200" />
      <Rope c={TAG} d="M200 72 C222 72 236 98 218 106" />
      <Rope c={OTHER} d="M85 64 C83 69 83 75 85 80" />
      <Coil side="front" from={218} to={128} y={72} h={34} n={6} />
      <Rope c={TAG} d="M128 106 L122 122" />
    </Art>,
    <Art key={3}>
      <Coil side="back" from={218} to={138} y={64} h={34} n={6} />
      <Rope c={OTHER} d="M300 48 H110 C70 48 70 86 110 86 H250" />
      <Rope d="M0 60 H200" />
      <Rope c={TAG} d="M200 60 C222 60 236 90 218 98" />
      <Rope c={TAG} d="M138 98 C138 112 124 112 122 96 C118 72 106 74 60 76 L20 90" />
      <Rope c={OTHER} d="M84 56 C80 62 79 72 84 79" />
      <Coil side="front" from={218} to={138} y={64} h={34} n={6} />
    </Art>,
    <Art key={4}>
      <Rope c={OTHER} d="M300 60 H126 C104 60 104 78 126 78 H214" />
      <Rope d="M0 66 H130" /><Rope c={TAG} d="M124 74 L92 92" />
      <Barrel from={122} to={186} y={69} h={17} />
    </Art>,
  ],
};
