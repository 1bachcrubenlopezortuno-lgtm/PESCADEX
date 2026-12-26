import { useEffect, useRef, useState, type FormEvent } from 'react';
import { OUTING_MODE_LABEL, type OutingMode, type Profile } from '../data/types';
import { ConditionsFields } from './ConditionsFields';
import type { Conditions } from './conditions';
import { PlaceField } from './PlaceField';
import { ErrorText } from '../ui/basics';
import type { StartInput } from './useActiveOuting';

export function StartOutingForm({ friends, onStart, onCancel }: { friends: Profile[]; onStart(i: StartInput): Promise<unknown>; onCancel(): void }) {
  const [mode, setMode] = useState<OutingMode>('surfcasting');
  const [companions, setCompanions] = useState<string[]>([]);
  const [shareExact, setShareExact] = useState(false);
  const [placeName, setPlaceName] = useState('');
  const [conditions, setConditions] = useState<Conditions>({});
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus(), []);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await onStart({ mode, companionIds: companions, shareExact, note: note.trim() || undefined, placeName: placeName.trim() || undefined, conditions });
    } catch {
      setError('No se pudo empezar la jornada. Revisa la conexión e inténtalo de nuevo.');
      setBusy(false);
    }
  }

  return (
    <form className="card" onSubmit={submit}>
      <h2 ref={heading} tabIndex={-1}>Nueva jornada</h2>
      <label className="field">
        Modalidad
        <select value={mode} onChange={(e) => setMode(e.target.value as OutingMode)}>
          {Object.entries(OUTING_MODE_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
      </label>
      <PlaceField value={placeName} onChange={setPlaceName} />
      <ConditionsFields value={conditions} onChange={setConditions} />
      {friends.length > 0 && (
        <fieldset className="field">
          <legend>Compañeros</legend>
          {friends.map((f) => (
            <label key={f.id} className="check">
              <input
                type="checkbox"
                checked={companions.includes(f.id)}
                onChange={(e) => setCompanions(e.target.checked ? [...companions, f.id] : companions.filter((x) => x !== f.id))}
              />
              {f.displayName}
            </label>
          ))}
        </fieldset>
      )}
      <label className="check">
        <input type="checkbox" checked={shareExact} onChange={(e) => setShareExact(e.target.checked)} />
        Compartir ubicación exacta con el grupo
      </label>
      <label className="field">
        Nota
        <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Levante flojo, marea subiendo…" />
      </label>
      {error && <ErrorText>{error}</ErrorText>}
      <div className="row">
        <button className="btn" disabled={busy}>{busy ? 'Empezando…' : 'Empezar'}</button>
        <button type="button" className="btn secondary" onClick={onCancel}>Cancelar</button>
      </div>
    </form>
  );
}
