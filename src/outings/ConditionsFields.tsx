import { useRef } from 'react';
import type { LatLng, OutingMode } from '../data/types';
import { ChipChoice } from '../ui/ChipChoice';
import { useWeather } from '../weather/useWeather';
import { SKY, TIDE, WATER, WIND, type Conditions } from './conditions';

/**
 * Cómo estaba el día. Si se sabe dónde y cuándo, se rellena con el parte;
 * lo que la persona haya tocado manda siempre sobre lo automático.
 */
export function ConditionsFields({ value, onChange, at, when, mode }: { value: Conditions; onChange(c: Conditions): void; at: LatLng | null; when: string | null; mode: OutingMode }) {
  const touched = useRef(new Set<keyof Conditions>(Object.keys(value) as (keyof Conditions)[]));
  const latest = useRef(value);
  latest.current = value;

  const state = useWeather(at, when, mode, (auto) => {
    const next: Conditions = { ...auto };
    for (const k of touched.current) Object.assign(next, { [k]: latest.current[k] });
    onChange(next);
  });

  function set<K extends keyof Conditions>(key: K, v: Conditions[K], measure?: keyof Conditions) {
    touched.current.add(key);
    const next = { ...value, [key]: v };
    // Si corriges el viento o el agua, la medida del parte deja de cuadrar.
    if (measure) {
      touched.current.add(measure);
      delete next[measure];
    }
    onChange(next);
  }

  const facts = [value.temp !== undefined && `${value.temp} °C`, value.windKmh !== undefined && `viento de ${value.windKmh} km/h`, value.wave !== undefined && `olas de ${value.wave.toLocaleString('es-ES')} m`].filter(Boolean).join(', ');
  return (
    <>
      <p className="hint" role="status">
        {state === 'loading' && 'Mirando el tiempo que hacía…'}
        {state === 'done' && `Rellenado con el parte${facts ? `: ${facts}` : ''}. Corrige lo que no cuadre.`}
        {state === 'failed' && 'No se pudo consultar el tiempo. Puedes elegirlo tú.'}
        {state === 'idle' && !at && 'Con el sitio en el mapa y la hora, esto se rellena solo.'}
      </p>
      <ChipChoice label="El cielo" options={SKY} value={value.sky} onChange={(v) => set('sky', v)} />
      <ChipChoice label="El viento" options={WIND} value={value.wind} onChange={(v) => set('wind', v, 'windKmh')} />
      <ChipChoice label="El agua" options={WATER} value={value.water} onChange={(v) => set('water', v, 'wave')} />
      {mode !== 'embalse' && mode !== 'rio' && <ChipChoice label="La marea" options={TIDE} value={value.tide} onChange={(v) => set('tide', v)} />}
    </>
  );
}
