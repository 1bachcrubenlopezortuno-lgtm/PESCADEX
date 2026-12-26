/** Cómo estaba el día. Todo es opcional. */
export const SKY = { sol: 'Soleado', nubes: 'Con nubes', cubierto: 'Cubierto', lluvia: 'Lluvia', niebla: 'Niebla', noche: 'De noche' } as const;
export const WIND = { calma: 'Sin viento', levante: 'Levante', poniente: 'Poniente', norte: 'Norte', sur: 'Sur' } as const;
export const WATER = { plato: 'Como un plato', rizada: 'Rizada', movida: 'Movida', brava: 'Muy movida', turbia: 'Turbia' } as const;

export type Sky = keyof typeof SKY;
export type Wind = keyof typeof WIND;
export type Water = keyof typeof WATER;

export interface Conditions {
  sky?: Sky;
  wind?: Wind;
  water?: Water;
}

/** Descarta lo que no se reconozca: el dato viene de una columna JSON. */
export function parseConditions(raw: unknown): Conditions {
  const o = (raw && typeof raw === 'object' ? raw : {}) as Record<string, string>;
  return {
    ...(o.sky in SKY && { sky: o.sky as Sky }),
    ...(o.wind in WIND && { wind: o.wind as Wind }),
    ...(o.water in WATER && { water: o.water as Water }),
  };
}

export function conditionLabels(c: Conditions): string[] {
  return [c.sky && SKY[c.sky], c.wind && (c.wind === 'calma' ? WIND.calma : `Viento de ${WIND[c.wind].toLowerCase()}`), c.water && `Agua ${WATER[c.water].toLowerCase()}`].filter((x): x is string => Boolean(x));
}
