import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useGeolocation } from '../catches/useGeolocation';
import { OUTING_MODE_LABEL, type LatLng, type OutingMode, type Profile } from '../data/types';
import { ConditionsFields } from './ConditionsFields';
import type { Conditions } from './conditions';
import { PlaceField } from './PlaceField';
import { GearPicker } from '../gear/GearPicker';
import { ErrorText } from '../ui/basics';
import type { StartInput } from './useActiveOuting';

export function StartOutingForm({ friends, recentGear, defaultMode = 'surfcasting', onStart, onCancel }: { friends: Profile[]; recentGear: string[]; defaultMode?: OutingMode; onStart(i: StartInput, at: LatLng | null): Promise<unknown>; onCancel(): void }) {
  const [pickedMode, setMode] = useState<OutingMode | null>(null);
  const mode = pickedMode ?? defaultMode;
  const [companions, setCompanions] = useState<string[]>([]);
  const [shareExact, setShareExact] = useState(false);
  const [placeName, setPlaceName] = useState('');
  const [conditions, setConditions] = useState<Conditions>({});
  const [gear, setGear] = useState('');
  const [note, setNote] = useState('');
  // El GPS se pide al abrir: sirve para el tiempo y para la ubicación de la jornada.
  const { request } = useGeolocation();
  const [at, setAt] = useState<LatLng | null>(null);
  const located = useRef<Promise<LatLng | null> | null>(null);
  const [when] = useState(() => new Date().toISOString());
  useEffect(() => {
    located.current = request();
    void located.current.then(setAt);
  }, [request]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus(), []);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await onStart({ mode, companionIds: companions, shareExact, note: note.trim() || undefined, placeName: placeName.trim() || undefined, conditions, gear: gear.trim() || undefined }, (await located.current) ?? null);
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
      <GearPicker value={gear} onChange={setGear} recent={recentGear} />
      <ConditionsFields value={conditions} onChange={setConditions} at={at} when={when} mode={mode} />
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
