import type { LatLng } from '../data/types';

/** El mismo punto, salvo el redondeo al guardarlo. */
export const samePoint = (a: LatLng | null, b: LatLng | null) =>
  Boolean(a && b && Math.abs(a.lat - b.lat) < 1e-6 && Math.abs(a.lng - b.lng) < 1e-6);
