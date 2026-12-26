import type { LatLng, Outing, Spot } from '../data/types';

const RAD = Math.PI / 180;
export function distanceKm(a: LatLng, b: LatLng): number {
  const h = Math.sin(((b.lat - a.lat) * RAD) / 2) ** 2 + Math.cos(a.lat * RAD) * Math.cos(b.lat * RAD) * Math.sin(((b.lng - a.lng) * RAD) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}

/**
 * Sitios donde esa persona ya ha pescado. En jornadas de otros solo se conoce la zona
 * de ~5 km, así que se da algo más de margen.
 */
export function visitedSpots(spots: Spot[], outings: Outing[], userId: string): Set<string> {
  const mine = outings.filter((o) => o.ownerId === userId || o.companionIds.includes(userId));
  return new Set(
    spots
      .filter((s) => mine.some((o) => (o.exact ? distanceKm(o.exact, s) <= 3 : o.approx ? distanceKm(o.approx, s) <= 5 : false)))
      .map((s) => s.id),
  );
}
