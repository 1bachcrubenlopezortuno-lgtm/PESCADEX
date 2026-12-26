import { useEffect, useRef, useState } from 'react';
import { saveRod } from '../data/api';
import type { Rod } from '../data/types';
import { ErrorText } from '../ui/basics';

const FIELDS: { key: 'rod' | 'reel' | 'action' | 'line' | 'leader' | 'extras'; label: string; placeholder: string; max: number }[] = [
  { key: 'rod', label: 'Caña', placeholder: 'Caperlan 2,70 m', max: 80 },
  { key: 'reel', label: 'Carrete', placeholder: '3000', max: 80 },
  { key: 'action', label: 'Acción', placeholder: '10-35 g', max: 80 },
  { key: 'line', label: 'Línea', placeholder: 'Trenzado 0,15 mm', max: 80 },
  { key: 'leader', label: 'Bajo de línea', placeholder: 'Fluorocarbono 0,28 mm', max: 80 },
  { key: 'extras', label: 'Accesorios', placeholder: 'Plomo, anzuelos, grapa, soporte…', max: 200 },
];

/** Alta o cambio de una caña personal. Sin <form>: puede ir dentro del formulario de la jornada. */
export function RodForm({ initial, onSaved, onCancel }: { initial?: Rod; onSaved(r: Rod): void; onCancel(): void }) {
  const [rod, setRod] = useState<Rod>(() => initial ?? { id: crypto.randomUUID(), name: '', rod: '', reel: '', action: '', line: '', leader: '', extras: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const first = useRef<HTMLInputElement>(null);
  useEffect(() => first.current?.focus(), []);

  async function save() {
    if (busy) return;
    if (!rod.name.trim()) {
      setError('Ponle un nombre a la caña, por ejemplo «La de spinning».');
      return first.current?.focus();
    }
    setBusy(true);
    setError(null);
    const clean = Object.fromEntries(Object.entries(rod).map(([k, v]) => [k, v.replace(/\s+/g, ' ').trim()])) as unknown as Rod;
    try {
      await saveRod(clean);
      onSaved(clean);
    } catch {
      setError('No se pudo guardar la caña. Hace falta conexión: inténtalo de nuevo.');
      setBusy(false);
    }
  }

  const title = initial ? 'Cambiar caña' : 'Caña nueva';
  const onEnter = (e: React.KeyboardEvent) => {
    if (e.key !== 'Enter') return;
    e.preventDefault(); // que no envíe el formulario de fuera
    void save();
  };
  return (
    <div className="nested" role="group" aria-label={title}>
      <h3>{title}</h3>
      <label className="field">
        Nombre de la caña
        <input ref={first} value={rod.name} maxLength={40} autoComplete="off" placeholder="La de spinning" onKeyDown={onEnter} onChange={(e) => setRod({ ...rod, name: e.target.value })} />
      </label>
      <div className="rod-fields">
        {FIELDS.map((f) => (
          <label key={f.key} className="field">
            {f.label}
            <input value={rod[f.key]} maxLength={f.max} autoComplete="off" placeholder={f.placeholder} onKeyDown={onEnter} onChange={(e) => setRod({ ...rod, [f.key]: e.target.value })} />
          </label>
        ))}
      </div>
      {error && <ErrorText>{error}</ErrorText>}
      <div className="row">
        <button type="button" className="btn" disabled={busy} onClick={() => void save()}>{busy ? 'Guardando…' : 'Guardar caña'}</button>
        <button type="button" className="btn secondary" disabled={busy} onClick={onCancel}>Cancelar</button>
      </div>
    </div>
  );
}
