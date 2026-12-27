import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { Species } from '../catalog/types';
import { CatchSpot } from '../catches/CatchSpot';
import { SpeciesPicker } from '../catches/SpeciesPicker';
import { OUTING_MODE_LABEL, type LatLng, type NewOuting, type Outing, type OutingMode, type Profile } from '../data/types';
import { BaitPicker, NO_BAIT, type Bait } from '../lures/BaitPicker';
import { ConditionsFields } from './ConditionsFields';
import { conditionLabels, type Conditions } from './conditions';
import { PlaceField } from './PlaceField';
import { GearPicker } from '../gear/GearPicker';
import { inheritedGear } from '../gear/rods';
import { ErrorText } from '../ui/basics';
import { MapPicker } from '../ui/MapPicker';
import { MeasureFields, measureInvalid, toGrams, toNumber } from '../ui/MeasureFields';
import { PhotoInput } from '../ui/PhotoInput';

export interface PastCatch {
  /** Fijo entre reintentos, para no duplicar si falla a medias. */
  id: string;
  speciesId: string;
  weightG?: number;
  lengthCm?: number;
  bait?: string;
  lureId?: string | null;
  gear?: string;
  photos: File[];
  /** Si falta, vale el sitio de la jornada. */
  location: LatLng | null;
}

interface Row {
  id: string;
  key: number;
  species: Species | null;
  weight: string;
  length: string;
  bait: Bait;
  gear: string;
  files: File[];
  spot: LatLng | null;
}

function localDateTime(day: string, time: string): Date {
  const [y, m, d] = day.split('-').map(Number);
  const [hh, mm] = time.split(':').map(Number);
  return new Date(y, m - 1, d, hh, mm);
}

const pad = (n: number) => String(n).padStart(2, '0');
const dayOf = (iso: string) => {
  const d = new Date(iso);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};
const timeOf = (iso: string | null) => {
  if (!iso) return '';
  const d = new Date(iso);
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

let nextKey = 0;
const emptyRow = (): Row => ({ id: crypto.randomUUID(), key: nextKey++, species: null, weight: '', length: '', bait: NO_BAIT, gear: '', files: [], spot: null });

/**
 * Apuntar una jornada que ya pasó (día, horas, sitio, participantes y lo que se pescó),
 * o editar una existente si se pasa `initial` (sin la parte de peces).
 */
export function PastOutingForm({ friends, recentGear, onSave, onCancel, initial }: { friends: Profile[]; recentGear: string[]; onSave(o: NewOuting, catches: PastCatch[]): Promise<void>; onCancel(): void; initial?: Outing }) {
  const editing = Boolean(initial);
  const [day, setDay] = useState(initial ? dayOf(initial.startedAt) : '');
  const [from, setFrom] = useState(initial ? timeOf(initial.startedAt) : '');
  const [to, setTo] = useState(initial ? timeOf(initial.endedAt) : '');
  const [mode, setMode] = useState<OutingMode>(initial?.mode ?? 'surfcasting');
  const [companions, setCompanions] = useState<string[]>(initial?.companionIds ?? []);
  const [location, setLocation] = useState<LatLng | null>(initial?.exact ?? null);
  const [placeName, setPlaceName] = useState(initial?.placeName ?? '');
  const [conditions, setConditions] = useState<Conditions>(initial?.conditions ?? {});
  const [gear, setGear] = useState(initial?.gear ?? '');
  const [note, setNote] = useState(initial?.note ?? '');
  const [rows, setRows] = useState<Row[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<{ msg: string; field?: 'day' | 'from' | 'to' } | null>(null);
  const [newId] = useState(() => crypto.randomUUID());
  const form = useRef<HTMLFormElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus(), []);

  /** Muestra el error junto al campo y lleva el foco hasta él. */
  function fail(msg: string, field?: 'day' | 'from' | 'to') {
    setError({ msg, field });
    if (field) form.current?.querySelector<HTMLInputElement>(`[name="${field}"]`)?.focus();
  }
  const invalid = (field: 'day' | 'from' | 'to') => (error?.field === field ? { 'aria-invalid': true, 'aria-describedby': 'when-error' } : {});

  const update = (key: number, patch: Partial<Row>) => setRows((rs) => rs.map((r) => (r.key === key ? { ...r, ...patch } : r)));

  async function submit(e: FormEvent) {
    e.preventDefault();
    // Al editar una jornada en curso se puede dejar "Hasta" vacío.
    const openEnded = editing && !initial!.endedAt && !to;
    if (!day) return fail('Indica el día de la jornada.', 'day');
    if (!from) return fail('Indica a qué hora empezasteis.', 'from');
    if (!to && !openEnded) return fail('Indica a qué hora terminasteis.', 'to');
    const start = localDateTime(day, from);
    const end = openEnded ? null : localDateTime(day, to);
    if (end && end <= start) return fail('La hora de fin tiene que ser posterior a la de inicio.', 'to');
    if (start > new Date()) return fail('Esa fecha todavía no ha llegado.', 'day');
    if (rows.some((r) => !r.species)) return fail('Elige la especie de cada pez o quita la fila.');
    if (rows.some((r) => measureInvalid(r.weight) || measureInvalid(r.length))) return fail('Revisa el peso y la medida de los peces: tienen que ser números.');
    setBusy(true);
    setError(null);
    try {
      await onSave(
        {
          id: initial?.id ?? newId,
          startedAt: start.toISOString(),
          endedAt: end?.toISOString(),
          mode,
          companionIds: companions,
          location,
          shareExact: initial?.shareExact ?? false,
          note: note.trim() || undefined,
          placeName: placeName.trim() || undefined,
          conditions,
          gear: gear.trim() || undefined,
        },
        rows.map((r) => {
          return {
            id: r.id,
            speciesId: r.species!.id,
            weightG: toGrams(r.weight),
            lengthCm: toNumber(r.length),
            bait: r.bait.text.trim() || undefined,
            lureId: r.bait.lureId,
            gear: r.gear.trim() || inheritedGear(gear) || undefined,
            photos: r.files,
            location: r.spot,
          };
        }),
      );
    } catch {
      fail('No se pudo guardar la jornada. Revisa la conexión y vuelve a pulsar Guardar.');
      setBusy(false);
    }
  }

  return (
    <form ref={form} className="card" onSubmit={submit} noValidate>
      <h2 ref={heading} tabIndex={-1}>{editing ? 'Editar jornada' : 'Jornada pasada'}</h2>
      <label className="field">
        Día
        <input type="date" name="day" {...invalid('day')} value={day} onChange={(e) => setDay(e.target.value)} />
      </label>
      <div className="row two">
        <label className="field">
          Desde
          <input type="time" name="from" {...invalid('from')} value={from} onChange={(e) => setFrom(e.target.value)} />
        </label>
        <label className="field">
          Hasta
          <input type="time" name="to" {...invalid('to')} value={to} onChange={(e) => setTo(e.target.value)} />
        </label>
      </div>
      {error?.field && <ErrorText id="when-error">{error.msg}</ErrorText>}
      <label className="field">
        Modalidad
        <select value={mode} onChange={(e) => setMode(e.target.value as OutingMode)}>
          {Object.entries(OUTING_MODE_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
      </label>

      <GearPicker value={gear} onChange={setGear} recent={recentGear} />
      <PlaceField value={placeName} onChange={setPlaceName} />
      <details className="more" open={editing && Boolean(location)}>
        <summary>{location ? 'Marcado en el mapa' : 'Marcar en el mapa'}</summary>
        <div className="more-body"><MapPicker value={location} onChange={setLocation} /></div>
      </details>

      <details className="more" open={editing}>
        <summary>{conditionLabels(conditions).join(', ') || 'Cómo estaba el día'}</summary>
        <div className="more-body"><ConditionsFields value={conditions} onChange={setConditions} at={location} when={day && from ? localDateTime(day, from).toISOString() : null} mode={mode} /></div>
      </details>

      {friends.length > 0 && (
        <fieldset className="field">
          <legend>Participantes</legend>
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

      {!editing && <>
      <h3>Lo que pescaste</h3>
      {rows.length === 0 && <p className="hint">Añade los peces, o guarda sin ellos si volvisteis en blanco.</p>}
      {rows.map((r, i) => (
        <div key={r.key} className="past-catch" data-testid={`past-catch-${i}`}>
          <div className="past-catch-head">
            <strong>Pez {i + 1}</strong>
            <button type="button" className="link-btn" aria-label={`Quitar pez ${i + 1}`} onClick={() => setRows((rs) => rs.filter((x) => x.key !== r.key))}>Quitar</button>
          </div>
          <SpeciesPicker value={r.species} onChange={(s) => update(r.key, { species: s })} />
          <MeasureFields weight={r.weight} length={r.length} onWeight={(v) => update(r.key, { weight: v })} onLength={(v) => update(r.key, { length: v })} />
          <BaitPicker value={r.bait} onChange={(bait) => update(r.key, { bait })} />
          <GearPicker single value={r.gear} onChange={(v) => update(r.key, { gear: v })} recent={recentGear} hint={inheritedGear(gear) ? 'Si lo dejas vacío, se apunta el de la jornada.' : undefined} />
          <CatchSpot
            value={r.spot}
            onChange={(spot) => update(r.key, { spot })}
            center={location ?? rows.find((x) => x.spot)?.spot}
            others={rows.flatMap((x) => (x.key !== r.key && x.spot ? [x.spot] : []))}
            fallback="Si no lo marcas, se usa el sitio de la jornada."
          />
          <PhotoInput label="Fotos" multiple files={r.files} onChange={(files) => update(r.key, { files })} />
        </div>
      ))}
      <button type="button" className="btn secondary block" onClick={() => setRows((rs) => [...rs, emptyRow()])}>Añadir pez</button>
      </>}

      <label className="field" style={{ marginTop: 14 }}>
        Nota
        <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Condiciones, anécdotas…" />
      </label>
      {error && !error.field && <ErrorText>{error.msg}</ErrorText>}
      <div className="row">
        <button className="btn" disabled={busy}>{busy ? 'Guardando…' : editing ? 'Guardar cambios' : 'Guardar jornada'}</button>
        <button type="button" className="btn secondary" onClick={onCancel}>Cancelar</button>
      </div>
    </form>
  );
}
