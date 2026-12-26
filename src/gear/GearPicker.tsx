import { useEffect, useRef, useState } from 'react';
import { listRods } from '../data/api';
import type { Rod } from '../data/types';
import { Icon } from '../ui/icons';
import { RodForm } from './RodForm';
import { gearLines, rodText } from './rods';

/**
 * Equipo usado: tus cañas guardadas con un toque, o escrito a mano.
 * En una jornada se pueden llevar varias (una por línea); en una captura, `single`.
 */
export function GearPicker({ value, onChange, recent = [], single = false, hint }: { value: string; onChange(v: string): void; recent?: string[]; single?: boolean; hint?: string }) {
  const [rods, setRods] = useState<Rod[]>([]);
  const [creating, setCreating] = useState(false);
  const add = useRef<HTMLButtonElement>(null);
  const back = useRef(false);

  useEffect(() => {
    listRods().then(setRods).catch(() => {});
  }, []);
  useEffect(() => {
    if (creating || !back.current) return;
    back.current = false;
    add.current?.focus();
  }, [creating]);

  const lines = gearLines(value);
  function toggle(text: string) {
    if (lines.includes(text)) onChange(lines.filter((l) => l !== text).join('\n'));
    else onChange(single ? text : [...lines, text].join('\n'));
  }
  const close = () => {
    back.current = true;
    setCreating(false);
  };

  // Que se lea entero, sin barra de desplazamiento dentro del cuadro.
  const rows = Math.min(10, Math.max(2, value.split('\n').reduce((n, l) => n + Math.ceil((l.length + 1) / 28), 0)));
  const mine = rods.map((r) => ({ id: r.id, name: r.name, text: rodText(r) }));
  const others = recent.filter((t) => !mine.some((m) => m.text === t)).slice(0, 3);
  return (
    <div className="choice" role="group" aria-label="Equipo de pesca">
      <label className="field">
        Equipo
        <textarea rows={rows} value={value} maxLength={1500} placeholder="Caña, carrete, línea…" onChange={(e) => onChange(e.target.value)} />
      </label>
      {hint && <p className="hint">{hint}</p>}
      {mine.length > 0 && (
        <div className="chips" role="group" aria-label="Tus cañas">
          {mine.map((m) => <button key={m.id} type="button" className="chip" aria-pressed={lines.includes(m.text)} onClick={() => toggle(m.text)}><Icon name="cana" size={20} />{m.name}</button>)}
        </div>
      )}
      {others.length > 0 && (
        <div className="chips" role="group" aria-label="Usado antes">
          {others.map((t) => <button key={t} type="button" className="chip clip" title={t} aria-pressed={lines.includes(t)} onClick={() => toggle(t)}><span>{t}</span></button>)}
        </div>
      )}
      {creating ? (
        <RodForm onCancel={close} onSaved={(r) => { setRods((all) => [...all, r]); toggle(rodText(r)); close(); }} />
      ) : (
        <button ref={add} type="button" className="btn secondary" onClick={() => setCreating(true)}>Guardar una caña nueva</button>
      )}
    </div>
  );
}
