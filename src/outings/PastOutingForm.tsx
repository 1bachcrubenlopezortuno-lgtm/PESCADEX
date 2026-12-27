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
import { normalizeName } from '../catalog/catalog';
import { readPhotoInfo } from '../data/photoInfo';
import { Icon } from '../ui/icons';
import { pickDay } from './photoDay';
import { dayOf, fishTime, localDateTime, outingRange, timeOf } from './times';
import { inheritedGear } from '../gear/rods';
import { ErrorText } from '../ui/basics';
import { MapPicker } from '../ui/MapPicker';
import { MeasureFields, measureInvalid, toGrams, toNumber } from '../ui/MeasureFields';
import { PhotoInput } from '../ui/PhotoInput';

export interface PastCatch {
  /** Fijo entre reintentos, para no duplicar si falla a medias. */
  id: string;
  caughtAt: string;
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
  /** «HH:MM», o vacío si no se sabe. */
  time: string;
  /** Cuándo se hizo su primera foto, si la foto lo dice. */
  takenAt: Date | null;
  spot: LatLng | null;
}

/** Un sitio donde ya ha pescado, con su punto exacto. */
export interface KnownPlace {
  name: string;
  at: LatLng;
}

type When = 'day' | 'from' | 'to';

let nextKey = 0;
const emptyRow = (): Row => ({ id: crypto.randomUUID(), key: nextKey++, species: null, weight: '', length: '', bait: NO_BAIT, gear: '', files: [], time: '', takenAt: null, spot: null });

/**
 * Apuntar una jornada que ya pasó (día, horas, sitio, participantes y lo que se pescó),
 * o editar una existente si se pasa `initial` (sin la parte de peces).
 */
export function PastOutingForm({ friends, recentGear, onSave, onCancel, initial, defaultMode = 'surfcasting', places = [] }: { friends: Profile[]; recentGear: string[]; onSave(o: NewOuting, catches: PastCatch[]): Promise<void>; onCancel(): void; initial?: Outing; defaultMode?: OutingMode; places?: KnownPlace[] }) {
  const editing = Boolean(initial);
  const [day, setDay] = useState(initial ? dayOf(initial.startedAt) : '');
  const [from, setFrom] = useState(initial ? timeOf(initial.startedAt) : '');
  const [to, setTo] = useState(initial ? timeOf(initial.endedAt) : '');
  // Mientras no la toques, la de tu última jornada (que puede llegar después de abrir el formulario).
  const [pickedMode, setMode] = useState<OutingMode | null>(initial?.mode ?? null);
  const mode = pickedMode ?? defaultMode;
  const [companions, setCompanions] = useState<string[]>(initial?.companionIds ?? []);
  const [location, setLocation] = useState<LatLng | null>(initial?.exact ?? null);
  const [locationFrom, setLocationFrom] = useState<'mano' | 'nombre' | null>(initial?.exact ? 'mano' : null);
  const [placeName, setPlaceName] = useState(initial?.placeName ?? '');
  const [conditions, setConditions] = useState<Conditions>(initial?.conditions ?? {});
  const [gear, setGear] = useState(initial?.gear ?? '');
  const [note, setNote] = useState(initial?.note ?? '');
  const [rows, setRows] = useState<Row[]>([]);
  const typed = useRef(new Set<When>()); // lo escrito a mano no se pisa con las fotos
  const [reading, setReading] = useState(false);
  const [photoNotice, setPhotoNotice] = useState('');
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

  const range = day && from ? outingRange(day, from, to) : null;
  const photoDay = rows.reduce<Date | null>((first, r) => (r.takenAt && (!first || r.takenAt < first) ? r.takenAt : first), null);

  function typeWhen(field: When, value: string) {
    typed.current.add(field);
    ({ day: setDay, from: setFrom, to: setTo })[field](value);
  }

  /** Un pez por foto, y día y horas según la primera y la última. */
  async function addDayPhotos(files: File[]) {
    const have = new Set(rows.flatMap((r) => r.files).map((f) => `${f.name}|${f.size}|${f.lastModified}`));
    const fresh = files.filter((f) => !have.has(`${f.name}|${f.size}|${f.lastModified}`));
    if (!fresh.length) return;
    setReading(true);
    setPhotoNotice('');
    const infos = await Promise.all(fresh.map(readPhotoInfo));
    const { kept, dropped } = pickDay(infos, rows.flatMap((r) => (r.takenAt ? [r.takenAt] : [])));
    const added = kept.map((i): Row => ({ ...emptyRow(), files: [i.file], time: timeOf(i.takenAt), takenAt: i.takenAt }));
    const all = [...rows, ...added];
    const times = all.flatMap((r) => (r.takenAt ? [r.takenAt] : [])).sort((a, b) => a.getTime() - b.getTime());
    // Mientras se leían se ha podido quitar o rellenar un pez: se parte de lo que haya ahora. Sin hora, al final.
    setRows((rs) => {
      const next = [...rs, ...added];
      return [...next.filter((r) => r.takenAt).sort((a, b) => a.takenAt!.getTime() - b.takenAt!.getTime()), ...next.filter((r) => !r.takenAt)];
    });
    if (times.length) {
      const [first, last] = [times[0], times[times.length - 1]];
      if (!typed.current.has('day')) setDay(dayOf(first));
      if (!typed.current.has('from')) setFrom(timeOf(first));
      if (!typed.current.has('to')) setTo(timeOf(last) === timeOf(first) ? '' : timeOf(last));
    }
    const gps = kept.find((i) => i.at)?.at;
    if (gps) setLocation((l) => l ?? gps);
    const unknown = kept.filter((i) => !i.takenAt).length;
    setPhotoNotice(
      [
        times.length > 0 && 'Día y horas puestos según las fotos: corrígelos si no cuadran.',
        unknown > 0 && (unknown === 1 ? 'Una foto no dice a qué hora se hizo.' : `${unknown} fotos no dicen a qué hora se hicieron.`),
        dropped > 0 && (dropped === 1 ? 'Una foto es de otro día y no se ha añadido.' : `${dropped} fotos son de otro día y no se han añadido.`),
      ].filter(Boolean).join(' '),
    );
    setReading(false);
  }

  /** Pasa las fotos al pez de arriba; de lo escrito manda lo de arriba y solo se rellenan los huecos. */
  function joinPrevious(key: number) {
    const i = rows.findIndex((r) => r.key === key);
    const [a, b] = [rows[i - 1], rows[i]];
    if (!a || !b) return;
    const joined: Row = {
      ...a,
      files: [...a.files, ...b.files],
      species: a.species ?? b.species,
      weight: a.weight || b.weight,
      length: a.length || b.length,
      bait: a.bait.text.trim() ? a.bait : b.bait,
      gear: a.gear.trim() ? a.gear : b.gear,
      time: a.time || b.time,
      takenAt: a.takenAt ?? b.takenAt,
      spot: a.spot ?? b.spot,
    };
    setRows((rs) => rs.filter((r) => r.key !== key).map((r) => (r.key === a.key ? joined : r)));
    form.current?.querySelector<HTMLElement>(`[data-row="${a.key}"]`)?.focus();
  }

  function changePlace(name: string) {
    setPlaceName(name);
    if (editing || (location && locationFrom !== 'nombre')) return;
    const known = places.find((p) => normalizeName(p.name) === normalizeName(name));
    setLocation(known?.at ?? null);
    setLocationFrom(known ? 'nombre' : null);
  }

  const update = (key: number, patch: Partial<Row>) => setRows((rs) => rs.map((r) => (r.key === key ? { ...r, ...patch } : r)));

  async function submit(e: FormEvent) {
    e.preventDefault();
    // Al editar una jornada en curso se puede dejar "Hasta" vacío.
    const openEnded = editing && !initial!.endedAt && !to;
    if (!day) return fail('Indica el día de la jornada.', 'day');
    if (!from) return fail('Indica a qué hora empezasteis.', 'from');
    if (!to && !openEnded) return fail('Indica a qué hora terminasteis.', 'to');
    const when = outingRange(day, from, to);
    const { start, end } = when;
    if (when.error) return fail(when.error, 'to');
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
            caughtAt: fishTime(when, day, r.time).toISOString(),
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
      {!editing && (
        <div className="photo-input">
          <input
            id="day-photos"
            className="sr-only"
            type="file"
            accept="image/*"
            multiple
            disabled={reading || busy}
            aria-label="Elegir las fotos del día"
            aria-describedby="day-photos-hint"
            onChange={(e) => {
              const files = Array.from(e.target.files ?? []);
              e.target.value = '';
              void addDayPhotos(files);
            }}
          />
          <label htmlFor="day-photos" className={`photo-drop${rows.length ? ' small' : ''}`}>
            <Icon name="camara" size={28} />
            <span>{rows.some((r) => r.files.length) ? 'Añadir más fotos del día' : 'Elegir las fotos del día'}</span>
          </label>
          <p className="hint" id="day-photos-hint" role="status">{reading ? 'Leyendo las fotos…' : photoNotice || 'Opcional: se crea un pez por foto y se rellenan el día y las horas.'}</p>
        </div>
      )}
      <label className="field">
        Día
        <input type="date" name="day" {...invalid('day')} value={day} onChange={(e) => typeWhen('day', e.target.value)} />
      </label>
      <div className="row two">
        <label className="field">
          Desde
          <input type="time" name="from" {...invalid('from')} value={from} onChange={(e) => typeWhen('from', e.target.value)} />
        </label>
        <label className="field">
          Hasta
          <input type="time" name="to" {...invalid('to')} value={to} onChange={(e) => typeWhen('to', e.target.value)} />
        </label>
      </div>
      {range?.overnight && !range.error && <p className="hint" role="status">Termina al día siguiente, el {range.end!.toLocaleDateString('es-ES', { day: 'numeric', month: 'long' })}.</p>}
      {day && photoDay && dayOf(photoDay) !== day && <p className="notice" role="status">Las fotos son del {photoDay.toLocaleDateString('es-ES', { day: 'numeric', month: 'long' })}, y has puesto otro día.</p>}
      {error?.field && <ErrorText id="when-error">{error.msg}</ErrorText>}
      <label className="field">
        Modalidad
        <select value={mode} onChange={(e) => setMode(e.target.value as OutingMode)}>
          {Object.entries(OUTING_MODE_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
      </label>

      <GearPicker value={gear} onChange={setGear} recent={recentGear} />
      <PlaceField value={placeName} onChange={changePlace} />
      <details className="more" open={editing && Boolean(location)}>
        <summary>{location ? 'Marcado en el mapa' : 'Marcar en el mapa'}</summary>
        <div className="more-body"><MapPicker value={location} onChange={(p) => { setLocation(p); setLocationFrom('mano'); }} /></div>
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
            <strong tabIndex={-1} data-row={r.key}>Pez {i + 1}</strong>
            <button type="button" className="link-btn" aria-label={`Quitar pez ${i + 1}`} onClick={() => setRows((rs) => rs.filter((x) => x.key !== r.key))}>Quitar</button>
          </div>
          <PhotoInput label="Fotos" multiple files={r.files} onChange={(files) => update(r.key, { files })} />
          {i > 0 && r.files.length > 0 && <button type="button" className="chip" onClick={() => joinPrevious(r.key)}>Es el mismo pez que el anterior</button>}
          <label className="field">
            Hora
            <input type="time" value={r.time} onChange={(e) => update(r.key, { time: e.target.value })} />
          </label>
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
        <button className="btn" disabled={busy || reading}>{busy ? 'Guardando…' : editing ? 'Guardar cambios' : 'Guardar jornada'}</button>
        <button type="button" className="btn secondary" onClick={onCancel}>Cancelar</button>
      </div>
    </form>
  );
}
