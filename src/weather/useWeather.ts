import { useEffect, useRef, useState } from 'react';
import type { LatLng, OutingMode } from '../data/types';
import type { Conditions } from '../outings/conditions';
import { fetchConditions } from './openMeteo';

export type WeatherState = 'idle' | 'loading' | 'done' | 'failed';

/** Pide el parte cuando se conocen sitio y hora, y lo entrega una vez por combinación. */
export function useWeather(at: LatLng | null, iso: string | null, mode: OutingMode, onReady: (c: Conditions) => void): WeatherState {
  const [state, setState] = useState<WeatherState>('idle');
  const ready = useRef(onReady);
  ready.current = onReady;
  const lat = at?.lat;
  const lng = at?.lng;
  useEffect(() => {
    if (lat === undefined || lng === undefined || !iso) return setState('idle');
    let alive = true;
    setState('loading');
    const t = setTimeout(() => {
      fetchConditions({ lat, lng }, iso, mode)
        .then((c) => {
          if (!alive) return;
          ready.current(c);
          setState('done');
        })
        .catch(() => alive && setState('failed'));
    }, 400); // mientras se teclea la hora o se mueve el punto, no pedir cada vez
    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, [lat, lng, iso, mode]);
  return state;
}
