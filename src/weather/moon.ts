const SYNODIC = 29.530588853;
const NEW_MOON = Date.UTC(2000, 0, 6, 18, 14); // luna nueva de referencia

/** Días desde la última luna nueva (0–29,5). */
export function moonAge(iso: string): number {
  const days = (new Date(iso).getTime() - NEW_MOON) / 86_400_000;
  return ((days % SYNODIC) + SYNODIC) % SYNODIC;
}

export function moonLabel(iso: string): string {
  const names = ['Luna nueva', 'Luna creciente', 'Cuarto creciente', 'Luna casi llena', 'Luna llena', 'Luna menguante', 'Cuarto menguante', 'Luna casi nueva'];
  return names[Math.round((moonAge(iso) / SYNODIC) * 8) % 8];
}
