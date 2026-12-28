import type { ReactNode } from 'react';
import type { Article, RigPart } from './types';

/** Cada pieza ocupa una casilla de 72×56; el hilo baja por x=26 y une unas con otras. */
const line = <path d="M26 0V56" stroke="var(--text)" strokeWidth={3} />;
const top = <path d="M26 0V14" stroke="var(--text)" strokeWidth={3} />;
const metal = { fill: 'none', stroke: 'var(--muted)', strokeWidth: 4, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;
const lure = { fill: 'var(--accent)' } as const;
const hook = (x: number, y: number) => <path d={`M${x} ${y}v16a8 8 0 0 0 16 0v-5l-4 4`} {...metal} />;

const PARTS: Record<RigPart, ReactNode> = {
  linea: line,
  plomo: <>{line}<path d="M26 10c9 10 12 18 12 24a12 12 0 0 1-24 0c0-6 3-14 12-24z" fill="var(--muted)" /></>,
  tope: <>{line}<circle cx={26} cy={28} r={7} fill="var(--accent)" /></>,
  giratorio: <>{line}<g {...metal} fill="var(--bg)"><circle cx={26} cy={15} r={6} /><circle cx={26} cy={41} r={6} /><path d="M26 22v12" strokeWidth={8} /></g></>,
  gameta: <>{line}<path d="M26 14C40 14 50 16 52 22" fill="none" stroke="var(--text)" strokeWidth={2.5} />{hook(52, 22)}</>,
  anzuelo: <>{top}{hook(26, 14)}</>,
  boya: <>{line}<path d="M26 4c8 4 11 12 11 20H15c0-8 3-16 11-20z" fill="var(--accent)" /><path d="M15 24h22c0 12-5 22-11 26-6-4-11-14-11-26z" fill="var(--text)" /></>,
  vinilo: <>{top}<circle cx={26} cy={18} r={7} fill="var(--muted)" /><path d="M20 23h12c2 8 0 14-3 18l7 9H16l7-9c-3-4-5-10-3-18z" {...lure} /><path d="M33 34h6v-8" {...metal} strokeWidth={3} /></>,
  senuelo: <>{top}<path d="M26 12c10 8 10 24 0 34-10-10-10-26 0-34z" {...lure} /><circle cx={26} cy={21} r={2.5} fill="var(--bg)" /><path d="M20 46a6 6 0 0 0 12 0M34 28a5 5 0 0 0 9 0" {...metal} strokeWidth={3} /></>,
  pluma: <>{line}<path d="M26 14C38 14 46 16 50 22" fill="none" stroke="var(--text)" strokeWidth={2.5} />{hook(50, 22)}<path d="M50 20c-7 8-8 14-6 22M50 20c0 8-1 16 1 24" stroke="var(--accent)" strokeWidth={3} fill="none" strokeLinecap="round" /></>,
  potera: <>{top}<path d="M26 12c8 8 9 18 5 28H21c-4-10-3-20 5-28z" {...lure} /><path d="M18 40l-5 7M22 42l-2 9M30 42l2 9M34 40l5 7" {...metal} strokeWidth={3} /></>,
  pelo: <>{top}{hook(26, 10)}<path d="M26 26C24 34 22 36 22 42" stroke="var(--text)" strokeWidth={2} fill="none" /><circle cx={22} cy={46} r={7} fill="var(--accent)" /></>,
};

/** El plomo que cierra el montaje no lleva hilo por debajo. */
const lastLead = <>{top}<path d="M26 12c9 10 12 16 12 22a12 12 0 0 1-24 0c0-6 3-12 12-22z" fill="var(--muted)" /></>;

export function RigArt({ rig }: { rig: NonNullable<Article['rig']> }) {
  return (
    <ol className="rig">
      {rig.map(({ part, label }, i) => (
        <li key={i}>
          <svg viewBox="0 0 72 56" width={72} height={56} aria-hidden="true" focusable="false">
            {part === 'plomo' && i === rig.length - 1 ? lastLead : PARTS[part]}
          </svg>
          <span>{label}</span>
        </li>
      ))}
    </ol>
  );
}
