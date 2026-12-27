import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { SPECIES_BY_ID } from '../catalog/catalog';
import type { Catch, Outing, Profile } from '../data/types';
import { MapView, type Pin } from '../map/MapView';
import { formatWeight } from '../ui/format';
import { samePoint } from '../ui/point';

/** Mapa de la jornada con el punto de cada pez que lo tenga marcado. */
export function OutingMap({ outing, catches, me, profiles }: { outing: Outing; catches: Catch[]; me: string; profiles: Profile[] }) {
  const navigate = useNavigate();
  const fish = catches.filter((c) => c.exact && !samePoint(c.exact, outing.exact));
  const pins = useMemo((): Pin[] => [
    ...(outing.exact ? [{ ...outing.exact, id: 'jornada', label: outing.placeName ?? 'Sitio de la jornada', color: '#ffffff' }] : []),
    ...fish.map((c) => ({
      ...c.exact!,
      id: c.id,
      label: SPECIES_BY_ID[c.speciesId]?.commonName ?? c.speciesId,
      detail: [c.weightG && formatWeight(c.weightG), c.userId === me ? 'Tú' : profiles.find((p) => p.id === c.userId)?.displayName].filter(Boolean).join(', '),
      color: c.userId === me ? '#dff55e' : '#7cc8ff',
      href: `/captura/${c.id}`,
    })),
  ], [outing, catches, me, profiles]); // eslint-disable-line react-hooks/exhaustive-deps
  const others = fish.some((c) => c.userId !== me);

  if (!fish.length) {
    return catches.some((c) => c.userId === me) ? <p className="hint">Para ver aquí dónde salió cada pez, pulsa «Editar» debajo de su foto y márcalo en el mapa.</p> : null;
  }
  return (
    <>
      <MapView pins={pins} focus={null} onOpen={navigate} label="Mapa de la jornada" maxZoom={16} small />
      <ul className="legend" aria-label="Colores del mapa">
        {fish.some((c) => c.userId === me) && <li><span className="dot been" />Tus peces</li>}
        {others && <li><span className="dot theirs" />De los demás</li>}
        {outing.exact && <li><span className="dot place" />Sitio de la jornada</li>}
      </ul>
    </>
  );
}
