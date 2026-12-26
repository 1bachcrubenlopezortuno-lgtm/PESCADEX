import { useId } from 'react';

/** Una opción (o ninguna) entre varias, a un toque. Volver a tocarla la quita. */
export function ChipChoice<T extends string>({ label, options, value, onChange }: { label: string; options: Record<T, string>; value: T | undefined; onChange(v: T | undefined): void }) {
  const id = useId();
  return (
    <div role="group" aria-labelledby={id} className="choice">
      <span id={id} className="choice-label">{label}</span>
      <div className="chips">
        {(Object.entries(options) as [T, string][]).map(([k, text]) => (
          <button key={k} type="button" className="chip" aria-pressed={value === k} onClick={() => onChange(value === k ? undefined : k)}>{text}</button>
        ))}
      </div>
    </div>
  );
}
