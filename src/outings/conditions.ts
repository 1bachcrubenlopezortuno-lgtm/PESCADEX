import type { LatLng, OutingMode } from '../data/types';

/** Cómo estaba el día. Todo es opcional. */
export const SKY = { sol: 'Soleado', nubes: 'Con nubes', cubierto: 'Cubierto', lluvia: 'Lluvia', niebla: 'Niebla', noche: 'De noche' } as const;
export const WIND = { calma: 'Sin viento', levante: 'Levante', poniente: 'Poniente', norte: 'Norte', sur: 'Sur' } as const;
export const WATER = { plato: 'Como un plato', rizada: 'Rizada', movida: 'Movida', brava: 'Muy movida', turbia: 'Turbia' } as const;

export type Sky = keyof typeof SKY;
export type Wind = keyof typeof WIND;
export type Water = keyof typeof WATER;

export const TIDE = { subiendo: 'Marea subiendo', bajando: 'Marea bajando', pleamar: 'Marea alta', bajamar: 'Marea baja' } as const;
export type Tide = keyof typeof TIDE;

/** Dónde mirar la marea de una captura. En agua dulce no hay. */
export const tideZone = (mode: OutingMode, at: LatLng | null): LatLng | null => (mode === 'embalse' || mode === 'rio' ? null : at);

export const isTide = (v: unknown): v is Tide => typeof v === 'string' && v in TIDE;

export interface Conditions {
  sky?: Sky;
  wind?: Wind;
  water?: Water;
  tide?: Tide;
  /** Medidas del parte: °C, km/h y metros de ola. */
  temp?: number;
  windKmh?: number;
  wave?: number;
}

/** Descarta lo que no se reconozca: el dato viene de una columna JSON. */
export function parseConditions(raw: unknown): Conditions {
  const o = (raw && typeof raw === 'object' ? raw : {}) as Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
  return {
    ...(o.sky in SKY && { sky: o.sky as Sky }),
    ...(o.wind in WIND && { wind: o.wind as Wind }),
    ...(o.water in WATER && { water: o.water as Water }),
    ...(o.tide in TIDE && { tide: o.tide as Tide }),
    ...Object.fromEntries((['temp', 'windKmh', 'wave'] as const).flatMap((k) => (typeof o[k] === 'number' ? [[k, o[k]]] : []))),
  };
}

const n = (v: number) => v.toLocaleString('es-ES', { maximumFractionDigits: 1 });

export function conditionLabels(c: Conditions): string[] {
  const wind = c.wind && (c.wind === 'calma' ? WIND.calma : `Viento de ${WIND[c.wind].toLowerCase()}${c.windKmh !== undefined ? `, ${n(c.windKmh)} km/h` : ''}`);
  const water = c.water && `Agua ${WATER[c.water].toLowerCase()}`;
  return [c.sky && SKY[c.sky], c.temp !== undefined && `${n(c.temp)} °C`, wind, water, c.wave !== undefined && `Olas de ${n(c.wave)} m`, c.tide && TIDE[c.tide]].filter((x): x is string => Boolean(x));
}
