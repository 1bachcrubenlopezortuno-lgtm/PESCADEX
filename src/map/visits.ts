import { normalizeName } from '../catalog/catalog';
import type { LatLng, Outing, Spot } from '../data/types';

const RAD = Math.PI / 180;
export function distanceKm(a: LatLng, b: LatLng): number {
  const h = Math.sin(((b.lat - a.lat) * RAD) / 2) ** 2 + Math.cos(a.lat * RAD) * Math.cos(b.lat * RAD) * Math.sin(((b.lng - a.lng) * RAD) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}

const mineOf = (outings: Outing[], userId: string) => outings.filter((o) => o.ownerId === userId || o.companionIds.includes(userId));

/** "Playa de Mazagón" y "Mazagón" son el mismo sitio. */
function sameName(a: string, b: string): boolean {
  const [x, y] = [normalizeName(a), normalizeName(b)];
  return x === y || (Math.min(x.length, y.length) >= 5 && (x.includes(y) || y.includes(x)));
}

function matches(o: Outing, s: Spot): boolean {
  const at = o.exact ?? o.approx;
  if (!at) return false;
  const km = distanceKm(at, s);
  if (o.placeName && sameName(o.placeName, s.name)) return km <= 8;
  // Con punto exacto tiene que ser el mismo sitio, no el de al lado.
  if (o.exact) return km <= 1.5;
  // De una zona de ~5 km no se puede deducir el sitio si la jornada ya dice que fue otro.
  return !o.placeName && km <= 5;
}

/** Sitios de la lista donde esa persona ya ha pescado. */
export function visitedSpots(spots: Spot[], outings: Outing[], userId: string): Set<string> {
  const mine = mineOf(outings, userId);
  return new Set(spots.filter((s) => mine.some((o) => matches(o, s))).map((s) => s.id));
}

export interface Place extends LatLng {
  id: string;
  name: string;
  outings: number;
  /** Solo se conoce la zona de ~5 km (jornada de otra persona). */
  approx: boolean;
}

/** Los sitios de sus jornadas con el nombre que les puso, salvo los que ya están en la lista. */
export function ownPlaces(spots: Spot[], outings: Outing[], userId: string): Place[] {
  const places: Place[] = [];
  // Primero las de punto exacto: son las que dan la posición buena.
  const mine = mineOf(outings, userId).sort((a, b) => Number(Boolean(b.exact)) - Number(Boolean(a.exact)));
  for (const o of mine) {
    const at = o.exact ?? o.approx;
    if (!at || !o.placeName || spots.some((s) => matches(o, s))) continue;
    const known = places.find((p) => normalizeName(p.name) === normalizeName(o.placeName!) && distanceKm(p, at) <= 15);
    if (known) known.outings++;
    else places.push({ id: `jornada-${o.id}`, name: o.placeName, lat: at.lat, lng: at.lng, outings: 1, approx: !o.exact });
  }
  return places;
}
