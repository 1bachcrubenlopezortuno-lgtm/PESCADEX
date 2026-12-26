import { useId } from 'react';

/** Número positivo escrito con coma o punto; undefined si está vacío o no es válido. */
export function toNumber(v: string): number | undefined {
  const n = Number(v.trim().replace(',', '.'));
  return v.trim() && Number.isFinite(n) && n > 0 ? n : undefined;
}

export const measureInvalid = (v: string) => Boolean(v.trim()) && toNumber(v) === undefined;

function Measure({ label, value, onChange, placeholder, note }: { label: string; value: string; onChange(v: string): void; placeholder: string; note?: string }) {
  const id = useId();
  const bad = measureInvalid(value);
  const msg = bad ? `Escribe un número, por ejemplo ${placeholder}` : note;
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <input id={id} inputMode="decimal" autoComplete="off" value={value} placeholder={placeholder} aria-invalid={bad || undefined} aria-describedby={msg ? `${id}-m` : undefined} onChange={(e) => onChange(e.target.value)} />
      <span id={`${id}-m`} role="status" className={bad ? 'error' : 'hint'}>{msg}</span>
    </div>
  );
}

export function MeasureFields({ weight, length, onWeight, onLength }: { weight: string; length: string; onWeight(v: string): void; onLength(v: string): void }) {
  const kg = toNumber(weight);
  // Lo habitual es escribir los gramos en la casilla de kilos.
  const note = kg && kg >= 100 ? `Son ${kg.toLocaleString('es-ES')} kilos. Si eran gramos, pon ${(kg / 1000).toLocaleString('es-ES')}` : undefined;
  return (
    <div className="row two">
      <Measure label="Peso (kg)" value={weight} onChange={onWeight} placeholder="1,2" note={note} />
      <Measure label="Medida (cm)" value={length} onChange={onLength} placeholder="35" />
    </div>
  );
}
