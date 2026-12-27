import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useEffect, useRef, useState } from 'react';
import { useGeolocation } from '../catches/useGeolocation';
import type { LatLng } from '../data/types';
import { Icon } from './icons';

const ANDALUCIA: [number, number] = [37.3, -4.8];

/** Mapa para elegir un punto tocando (OpenStreetMap). */
export function MapPicker({ value, onChange, center, others, hint = 'Toca el sitio donde pescasteis.' }: { value: LatLng | null; onChange(p: LatLng): void; /** Dónde abrir el mapa si aún no hay punto. */ center?: LatLng | null; /** Puntos ya marcados, de referencia. */ others?: LatLng[]; hint?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const marker = useRef<L.CircleMarker | null>(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  const { request } = useGeolocation();
  const [locating, setLocating] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!box.current || map.current) return;
    const start = value ?? center;
    const m = L.map(box.current, { zoomControl: true, attributionControl: true }).setView(start ? [start.lat, start.lng] : ANDALUCIA, start ? (center ? 15 : 13) : 7);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 18,
      attribution: '© OpenStreetMap',
    }).addTo(m);
    m.on('click', (e: L.LeafletMouseEvent) => onChangeRef.current({ lat: e.latlng.lat, lng: e.latlng.lng }));
    map.current = m;
    for (const p of others ?? []) L.circleMarker([p.lat, p.lng], { radius: 6, color: '#071b3f', weight: 2, fillColor: '#ff7f50', fillOpacity: 1, interactive: false }).addTo(m);
    // Si el mapa nace plegado u oculto, hay que recolocarlo al mostrarse.
    const ro = 'ResizeObserver' in window ? new ResizeObserver(() => m.invalidateSize()) : null;
    ro?.observe(box.current);
    return () => {
      ro?.disconnect();
      m.remove();
      map.current = null;
      marker.current = null;
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const m = map.current;
    if (!m) return;
    if (!value) {
      marker.current?.remove();
      marker.current = null;
      return;
    }
    const ll: [number, number] = [value.lat, value.lng];
    // El punto puede venir de una foto o del nombre del sitio: que se vea.
    if (!m.getBounds().contains(ll)) m.setView(ll, 13);
    if (marker.current) marker.current.setLatLng(ll);
    else marker.current = L.circleMarker(ll, { radius: 10, color: '#36e0c2', weight: 3, fillColor: '#36e0c2', fillOpacity: 0.5 }).addTo(m);
  }, [value]);

  async function useMine() {
    setLocating(true);
    setFailed(false);
    const p = await request();
    setLocating(false);
    if (p) {
      onChange(p);
      map.current?.setView([p.lat, p.lng], 14);
    } else setFailed(true);
  }

  function markCenter() {
    const c = map.current?.getCenter();
    if (c) onChange({ lat: c.lat, lng: c.lng });
  }

  return (
    <div className="map-picker" role="group" aria-label="Sitio en el mapa">
      <p className="hint">{hint}<span className="sr-only"> Con teclado, mueve el mapa con las flechas y pulsa Marcar el centro.</span></p>
      <div className="map-frame">
        <div ref={box} className="map-box" aria-label="Mapa" />
        <span className="map-cross" aria-hidden="true" />
      </div>
      <div className="row">
        <button type="button" className="chip" onClick={() => void useMine()} disabled={locating}>
          <Icon name="sitio" size={18} />
          {locating ? 'Buscando…' : 'Usar mi ubicación actual'}
        </button>
        <button type="button" className="chip" onClick={markCenter}>Marcar el centro</button>
      </div>
      <p className="hint" role="status">{failed ? 'No se pudo obtener tu ubicación. Marca el sitio en el mapa.' : value ? 'Sitio marcado.' : ''}</p>
    </div>
  );
}
