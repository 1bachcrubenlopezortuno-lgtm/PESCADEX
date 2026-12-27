import { useState } from 'react';
import type { LatLng } from '../data/types';
import { MapPicker } from '../ui/MapPicker';

/** Punto donde salió un pez. Si no se marca, vale el que diga `fallback`. */
export function CatchSpot({ value, onChange, center, others, fallback }: { value: LatLng | null; onChange(p: LatLng | null): void; center?: LatLng | null; others?: LatLng[]; fallback?: string }) {
  // El mapa se crea al abrirlo: en una jornada con muchos peces habría uno por pez.
  const [opened, setOpened] = useState(false);
  return (
    <details className="more" onToggle={(e) => { if (e.currentTarget.open) setOpened(true); }}>
      <summary>{value ? 'Dónde salió: marcado en el mapa' : 'Marcar dónde salió'}</summary>
      {opened && (
        <div className="more-body">
          <MapPicker value={value} onChange={onChange} center={center} others={others} hint="Toca el punto donde salió el pez." />
          {fallback && (value
            ? <button type="button" className="link-btn plain" onClick={() => onChange(null)}>Quitar el punto</button>
            : <p className="hint">{fallback}</p>)}
        </div>
      )}
    </details>
  );
}
