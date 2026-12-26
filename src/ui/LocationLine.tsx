import type { LatLng } from '../data/types';

export function LocationLine({ exact, approx }: { exact: LatLng | null; approx: LatLng | null }) {
  const p = exact ?? approx;
  if (!p) return <>Sin ubicación</>;
  const href = `https://www.openstreetmap.org/?mlat=${p.lat}&mlon=${p.lng}#map=${exact ? 15 : 12}/${p.lat}/${p.lng}`;
  return (
    <a className="inline-link" href={href} target="_blank" rel="noreferrer">
      {exact ? 'Ver el punto exacto' : 'Ver la zona (unos 5 km)'}
      <span className="sr-only"> en el mapa, se abre en otra pestaña</span>
    </a>
  );
}
