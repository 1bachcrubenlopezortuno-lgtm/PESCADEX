import { useEffect, useId, useState } from 'react';
import { normalizeName } from '../catalog/catalog';
import { listOutings } from '../data/api';

/** Nombre del sitio, con los sitios donde ya ha pescado el grupo como sugerencias. */
export function PlaceField({ value, onChange }: { value: string; onChange(v: string): void }) {
  const id = useId();
  const [places, setPlaces] = useState<string[]>([]);
  useEffect(() => {
    listOutings({})
      .then((all) => {
        const uses = new Map<string, number>();
        for (const o of all) if (o.placeName) uses.set(o.placeName, (uses.get(o.placeName) ?? 0) + 1);
        setPlaces([...uses].sort((a, b) => b[1] - a[1]).map(([p]) => p));
      })
      .catch(() => {});
  }, []);
  const n = normalizeName(value);
  const shown = places.filter((p) => p !== value && normalizeName(p).includes(n)).slice(0, 5);
  return (
    <div className="field">
      <label htmlFor={id}>Nombre del sitio</label>
      <input id={id} value={value} maxLength={80} autoComplete="off" placeholder="Playa de la Fontanilla" onChange={(e) => onChange(e.target.value)} />
      {shown.length > 0 && (
        <div className="chips" role="group" aria-label="Sitios donde ya habéis pescado">
          {shown.map((p) => <button key={p} type="button" className="chip" onClick={() => onChange(p)}>{p}</button>)}
        </div>
      )}
    </div>
  );
}
