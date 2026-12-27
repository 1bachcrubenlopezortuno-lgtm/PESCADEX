import { useId } from 'react';

/** Número positivo escrito con coma o punto; undefined si está vacío o no es válido. */
export function toNumber(v: string): number | undefined {
  const n = Number(v.trim().replace(',', '.'));
  return v.trim() && Number.isFinite(n) && n > 0 ? n : undefined;
}

/** Peso en gramos. "1.200" son mil doscientos, no uno coma dos. */
export function toGrams(v: string): number | undefined {
  const t = v.trim();
  const n = toNumber(/^\d{1,3}(\.\d{3})+$/.test(t) ? t.replace(/\./g, '') : t);
  return n && Math.max(1, Math.round(n));
}

export const measureInvalid = (v: string) => Boolean(v.trim()) && toNumber(v) === undefined;

function Measure({ label, value, onChange, placeholder, note }: { label: string; value: string; onChange(v: string): void; placeholder: string; note?: string }) {
  const id = useId();
  const bad = measureInvalid(value);
  const msg = bad ? `Escribe un número, por ejemplo ${placeholder}` : (note ?? 'Opcional');
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <input id={id} inputMode="decimal" autoComplete="off" value={value} placeholder={placeholder} aria-invalid={bad || undefined} aria-describedby={msg ? `${id}-m` : undefined} onChange={(e) => onChange(e.target.value)} />
      <span id={`${id}-m`} role="status" className={bad ? 'error' : 'hint'}>{msg}</span>
    </div>
  );
}

export function MeasureFields({ weight, length, onWeight, onLength }: { weight: string; length: string; onWeight(v: string): void; onLength(v: string): void }) {
  const g = toGrams(weight);
  // Quien piensa en kilos escribe "1,5".
  const note = g && g < 10 ? `¿Son kilos? Pon ${Math.round(toNumber(weight)! * 1000)}` : undefined;
  return (
    <div className="row two">
      <Measure label="Peso (g)" value={weight} onChange={onWeight} placeholder="800" note={note} />
      <Measure label="Medida (cm)" value={length} onChange={onLength} placeholder="35" />
    </div>
  );
}
