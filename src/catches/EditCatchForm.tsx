import { useEffect, useRef, useState, type FormEvent } from 'react';
import { SPECIES_BY_ID } from '../catalog/catalog';
import type { Species } from '../catalog/types';
import { updateCatch } from '../data/api';
import type { Catch } from '../data/types';
import { BaitPicker } from '../lures/BaitPicker';
import { ErrorText } from '../ui/basics';
import { MeasureFields, measureInvalid, toNumber } from '../ui/MeasureFields';
import { SpeciesPicker } from './SpeciesPicker';

export function EditCatchForm({ value: c, onSaved, onCancel }: { value: Catch; onSaved(): void; onCancel(): void }) {
  const [species, setSpecies] = useState<Species | null>(SPECIES_BY_ID[c.speciesId] ?? null);
  const [weight, setWeight] = useState(c.weightG ? String(c.weightG / 1000).replace('.', ',') : '');
  const [length, setLength] = useState(c.lengthCm ? String(c.lengthCm).replace('.', ',') : '');
  const [bait, setBait] = useState({ text: c.bait ?? '', lureId: c.lureId });
  const [gear, setGear] = useState(c.gear ?? '');
  const [note, setNote] = useState(c.note ?? '');
  const [shareExact, setShareExact] = useState(c.shareExact);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus(), []);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!species) return setError('Elige la especie.');
    if (measureInvalid(weight) || measureInvalid(length)) return setError('Revisa el peso y la medida: tienen que ser números.');
    setBusy(true);
    setError(null);
    const kg = toNumber(weight);
    try {
      await updateCatch(c.id, { speciesId: species.id, weightG: kg ? Math.round(kg * 1000) : undefined, lengthCm: toNumber(length), bait: bait.text, lureId: bait.lureId, gear, note, shareExact });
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
      <BaitPicker value={bait} onChange={setBait} />
      <label className="field">
        Equipo
        <input value={gear} maxLength={120} onChange={(e) => setGear(e.target.value)} />
      </label>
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
