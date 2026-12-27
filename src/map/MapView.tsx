import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useEffect, useRef } from 'react';
import type { LatLng } from '../data/types';

export interface Pin extends LatLng {
  id: string;
  label: string;
  detail?: string;
  color: string;
  /** Radio en metros: se dibuja como zona en vez de como punto. */
  area?: number;
  hollow?: boolean;
  /** Sitio donde ya has pescado: el mapa se abre encuadrando estos. */
  been?: boolean;
  href?: string;
}

/** Mapa con puntos y zonas. `focus` centra uno; la lista de la pantalla es la alternativa accesible. */
export function MapView({ pins, focus, onOpen, label = 'Mapa de pesca', maxZoom = 11, small = false }: { pins: Pin[]; focus: string | null; onOpen(href: string): void; label?: string; maxZoom?: number; small?: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const layer = useRef<L.LayerGroup | null>(null);
  const marks = useRef(new Map<string, L.Circle | L.CircleMarker>());
  const open = useRef(onOpen);
  open.current = onOpen;

  useEffect(() => {
    if (!box.current) return;
    const m = L.map(box.current).setView([37.2, -4.8], 7);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 18, attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' }).addTo(m);
    layer.current = L.layerGroup().addTo(m);
    map.current = m;
    return () => {
      m.remove();
      map.current = null;
    };
  }, []);

  useEffect(() => {
    const g = layer.current;
    if (!g) return;
    g.clearLayers();
    marks.current.clear();
    for (const p of pins) {
      const style = { color: p.area ? p.color : '#071b3f', weight: 2, fillColor: p.hollow ? '#fff' : p.color, fillOpacity: p.area ? 0.25 : 1 };
      const mark = p.area ? L.circle([p.lat, p.lng], { ...style, radius: p.area }) : L.circleMarker([p.lat, p.lng], { ...style, radius: 9 });
      // Con nodos y textContent: los nombres los escribe la gente y no deben interpretarse como HTML.
      const pop = document.createElement('div');
      const t = document.createElement('strong');
      t.textContent = p.label;
      pop.append(t);
      if (p.detail) {
        const d = document.createElement('p');
        d.textContent = p.detail;
        pop.append(d);
      }
      if (p.href) {
        const b = document.createElement('button');
        b.type = 'button';
        b.textContent = 'Ver';
        b.onclick = () => open.current(p.href!);
        pop.append(b);
      }
      mark.bindPopup(pop).addTo(g);
      marks.current.set(p.id, mark);
    }
    const been = pins.filter((p) => p.been);
    const frame = been.length ? been : pins;
    if (frame.length) map.current?.fitBounds(L.latLngBounds(frame.map((p) => [p.lat, p.lng])), { padding: [36, 36], maxZoom, animate: false });
  }, [pins, maxZoom]);

  useEffect(() => {
    const mark = focus ? marks.current.get(focus) : undefined;
    if (!mark || !map.current) return;
    map.current.setView(mark.getLatLng(), 12);
    mark.openPopup();
  }, [focus, pins]);

  return <div ref={box} className={`map-box${small ? '' : ' big'}`} role="region" aria-label={label} />;
}
