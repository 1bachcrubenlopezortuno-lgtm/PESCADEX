import { useEffect, useRef, useState, type FormEvent } from 'react';
import { SPECIES_BY_ID } from '../catalog/catalog';
import type { Species } from '../catalog/types';
import { updateCatch } from '../data/api';
import type { Catch } from '../data/types';
import { BaitPicker } from '../lures/BaitPicker';
import { GearPicker } from '../gear/GearPicker';
import { ErrorText } from '../ui/basics';
import { toLocalInput } from '../ui/format';
import { MeasureFields, measureInvalid, toGrams, toNumber } from '../ui/MeasureFields';
import { CatchSpot } from './CatchSpot';
import { samePoint } from '../ui/point';
import { SpeciesPicker } from './SpeciesPicker';

export function EditCatchForm({ value: c, onSaved, onCancel }: { value: Catch; onSaved(): void; onCancel(): void }) {
  const [species, setSpecies] = useState<Species | null>(SPECIES_BY_ID[c.speciesId] ?? null);
  const [weight, setWeight] = useState(c.weightG ? String(c.weightG) : '');
  const [length, setLength] = useState(c.lengthCm ? String(c.lengthCm).replace('.', ',') : '');
  const [bait, setBait] = useState({ text: c.bait ?? '', lureId: c.lureId });
  const [gear, setGear] = useState(c.gear ?? '');
  const [note, setNote] = useState(c.note ?? '');
  const [shareExact, setShareExact] = useState(c.shareExact);
  const [when, setWhen] = useState(() => toLocalInput(c.caughtAt));
  const [spot, setSpot] = useState(c.exact);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus(), []);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!species) return setError('Elige la especie.');
    if (measureInvalid(weight) || measureInvalid(length)) return setError('Revisa el peso y la medida: tienen que ser números.');
    if (!when) return setError('Indica el día y la hora.');
    const at = new Date(when);
    if (at > new Date()) return setError('Esa fecha todavía no ha llegado.');
    setBusy(true);
    setError(null);
    try {
      await updateCatch(c.id, { speciesId: species.id, weightG: toGrams(weight), lengthCm: toNumber(length), bait: bait.text, lureId: bait.lureId, gear, note, shareExact, caughtAt: when === toLocalInput(c.caughtAt) ? undefined : at.toISOString(), location: spot && !samePoint(spot, c.exact) ? spot : undefined });
      onSaved();
    } catch {
      setError('No se pudieron guardar los cambios. Revisa la conexión e inténtalo de nuevo.');
      setBusy(false);
    }
  }

  return (
    <form className="card" onSubmit={submit} noValidate>
      <h2 ref={heading} tabIndex={-1}>Editar captura</h2>
      <SpeciesPicker value={species} onChange={setSpecies} />
      <MeasureFields weight={weight} length={length} onWeight={setWeight} onLength={setLength} />
      <label className="field">
        Día y hora
        <input type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} />
      </label>
      <CatchSpot value={spot} onChange={setSpot} center={c.exact ?? c.approx} />
      <BaitPicker value={bait} onChange={setBait} />
      <GearPicker single value={gear} onChange={setGear} />
      <label className="field">
        Nota
        <textarea rows={3} value={note} onChange={(e) => setNote(e.target.value)} />
      </label>
      <label className="check">
        <input type="checkbox" checked={shareExact} onChange={(e) => setShareExact(e.target.checked)} />
        Compartir ubicación exacta con el grupo
      </label>
      {error && <ErrorText>{error}</ErrorText>}
      <div className="row">
        <button className="btn" disabled={busy}>{busy ? 'Guardando…' : 'Guardar cambios'}</button>
        <button type="button" className="btn secondary" onClick={onCancel}>Cancelar</button>
      </div>
    </form>
  );
}
