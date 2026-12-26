import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useAuth } from '../auth/AuthProvider';
import type { Species } from '../catalog/types';
import { addCatchPhoto, createCatch, getOuting, listOutings, toGameCatch } from '../data/api';
import { preparePhoto } from '../data/photo';
import type { LatLng, Outing } from '../data/types';
import { levelInfo } from '../game/levels';
import { catchXpEvents, totalXp, type GameCatch } from '../game/xp';
import { useActiveOuting } from '../outings/useActiveOuting';
import { useMyCatches } from '../pescadex/useMyCatches';
import { SPECIES_BY_ID, capturable } from '../catalog/catalog';
import { ErrorText, usePageTitle } from '../ui/basics';
import { MeasureFields, measureInvalid, toNumber } from '../ui/MeasureFields';
import { PhotoInput } from '../ui/PhotoInput';
import { BaitPicker, NO_BAIT, type Bait } from '../lures/BaitPicker';
import { SpeciesPicker } from './SpeciesPicker';
import { useGeolocation } from './useGeolocation';

interface Result {
  catchId: string;
  messages: string[];
  warnings: string[];
}

/** 'YYYY-MM-DDTHH:mm' en hora local, para <input type="datetime-local">. */
function toLocalInput(iso: string): string {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function RegisterPage() {
  const { profile } = useAuth();
  const me = profile!.id;
  const { active, start } = useActiveOuting();
  const { catches: myCatches, reload } = useMyCatches(me);
  const { request } = useGeolocation();
  const [params] = useSearchParams();
  usePageTitle('Registrar captura');
  const targetId = params.get('jornada');
  const [target, setTarget] = useState<Outing | null>(null);
  const [caughtAtInput, setCaughtAtInput] = useState('');

  useEffect(() => {
    if (!targetId) return;
    getOuting(targetId)
      .then(({ outing }) => {
        setTarget(outing);
        setCaughtAtInput(toLocalInput(outing.startedAt));
      })
      .catch(() => setError('No se encontró la jornada.'));
  }, [targetId]);
  // Captura en una jornada que no es la que está en curso: no se usa el GPS de ahora.
  const pastOuting = target !== null && !(active && active.id === target.id);

  const [catchId, setCatchId] = useState(() => crypto.randomUUID());
  const [files, setFiles] = useState<File[]>([]);
  const [species, setSpecies] = useState<Species | null>(() => {
    const s = SPECIES_BY_ID[params.get('especie') ?? ''];
    return s && capturable(s) ? s : null;
  });
  const [weight, setWeight] = useState('');
  const [length, setLength] = useState('');
  const [bait, setBait] = useState<Bait>(NO_BAIT);
  const [gear, setGear] = useState('');
  const [note, setNote] = useState('');
  const [shareExact, setShareExact] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const savingRef = useRef(false);
  const locationRef = useRef<Promise<LatLng | null> | null>(null);

  useEffect(() => {
    locationRef.current = targetId ? null : request();
  }, [request, catchId, targetId]);

  function reset() {
    setCatchId(crypto.randomUUID());
    setFiles([]);
    setSpecies(null);
    setWeight('');
    setLength('');
    setBait(NO_BAIT);
    setGear('');
    setNote('');
    setShareExact(false);
    setResult(null);
    setError(null);
  }

  async function save(e: FormEvent) {
    e.preventDefault();
    if (!species || savingRef.current) return;
    if (measureInvalid(weight) || measureInvalid(length)) return setError('Revisa el peso y la medida: tienen que ser números.');
    if (targetId && !target) return setError('Aún no se ha cargado la jornada. Espera un momento y vuelve a guardar.');
    savingRef.current = true;
    setSaving(true);
    setError(null);
    try {
      const myOutings = await listOutings({ userId: me });
      const location = pastOuting ? (target?.exact ?? null) : ((await locationRef.current) ?? null);
      const outing = target ?? active ?? (await start({ mode: 'otra', companionIds: [], shareExact: false }, location));
      const newOuting = !myOutings.some((o) => o.id === outing.id);
      const caughtAt = pastOuting && caughtAtInput ? new Date(caughtAtInput).toISOString() : new Date().toISOString();
      const kg = toNumber(weight);
      const weightG = kg ? Math.round(kg * 1000) : undefined;
      const lengthCm = toNumber(length);
      const saved = await createCatch({
        id: catchId,
        outingId: outing.id,
        speciesId: species.id,
        caughtAt,
        weightG,
        lengthCm,
        bait: bait.text,
        lureId: bait.lureId,
        gear,
        note,
        shareExact,
        location,
      });

      let uploaded = 0;
      const warnings: string[] = [];
      try {
        for (const f of files) {
          await addCatchPhoto(catchId, await preparePhoto(f));
          uploaded++;
        }
      } catch (err) {
        const why = err instanceof Error ? ` (${err.message})` : '';
        warnings.push(`La captura se guardó, pero no se pudo subir la foto${why}. Añádela desde el detalle de la captura.`);
      }
      if (saved === 'pendiente') warnings.push('Guardada en el móvil: se subirá sola cuando haya conexión.');
      if (!location && !pastOuting) warnings.push('Sin ubicación: no se pudo obtener el GPS.');

      const before: GameCatch[] = myCatches.map(toGameCatch);
      const mine: GameCatch = { id: catchId, speciesId: species.id, caughtAt, photoCount: uploaded, weightG: weightG ?? null, lengthCm: lengthCm ?? null };
      const outingCount = myOutings.length;
      const xpBefore = totalXp(before, outingCount);
      const xpAfter = totalXp([...before, mine], outingCount + (newOuting ? 1 : 0));
      const ev = catchXpEvents([...before, mine]).find((x) => x.catchId === catchId);
      const messages: string[] = [];
      if (!ev) {
        messages.push('Captura guardada sin foto');
        if (!files.length) warnings.push('Para que dé XP y desbloquee la especie, añádele una foto desde la captura.');
      }
      else if (ev.firstOfSpecies) messages.push(`¡Nueva especie! +${ev.xp} XP`);
      else messages.push(ev.record ? `¡Récord personal! +${ev.xp} XP` : `+${ev.xp} XP`);
      const lb = levelInfo(xpBefore);
      const la = levelInfo(xpAfter);
      if (la.level > lb.level) messages.push(`¡Subida de nivel! Nivel ${la.level} · ${la.title}`);

      setResult({ catchId, messages, warnings });
      reload();
    } catch (err) {
      setError(err instanceof Error && err.message === 'protected_species' ? 'Esa especie está protegida y no se puede registrar.' : 'No se pudo guardar la captura. Revisa la conexión e inténtalo de nuevo.');
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }

  const doneRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (!result) return;
    window.scrollTo(0, 0);
    doneRef.current?.focus({ preventScroll: true });
  }, [result]);

  if (result) {
    return (
      <div className="register-done">
        <h1 ref={doneRef} tabIndex={-1} className="celebrate">{result.messages[0]}</h1>
        {result.messages.slice(1).map((m) => <p key={m} className="celebrate-more">{m}</p>)}
        {species && <p>{species.commonName}</p>}
        {result.warnings.map((w) => <p key={w} className="notice">{w}</p>)}
        <Link className="btn block" to={`/captura/${result.catchId}`}>Ver captura</Link>
        <button className="btn secondary block" onClick={reset}>Registrar otra</button>
      </div>
    );
  }

  const gears = [...new Set(myCatches.map((c) => c.gear).filter((g): g is string => Boolean(g)))];
  return (
    <form onSubmit={save} noValidate>
      <h1>Registrar captura</h1>
      <p className="muted">
        {target
          ? `Se añadirá a la jornada del ${new Date(target.startedAt).toLocaleDateString('es-ES', { day: 'numeric', month: 'long' })}.`
          : active
            ? 'Se añadirá a tu jornada en curso.'
            : 'Se creará una jornada nueva para esta captura.'}
      </p>

      <PhotoInput label="Fotos" multiple files={files} onChange={setFiles} />
      <SpeciesPicker value={species} onChange={setSpecies} />
      <MeasureFields weight={weight} length={length} onWeight={setWeight} onLength={setLength} />
      <BaitPicker value={bait} onChange={setBait} />

      {pastOuting && (
        <label className="field">
          Día y hora de la captura
          <input type="datetime-local" value={caughtAtInput} onChange={(e) => setCaughtAtInput(e.target.value)} />
        </label>
      )}

      <details className="more">
        <summary>Equipo y nota</summary>
        <label className="field">
          Equipo
          <input list="gear-suggestions" value={gear} maxLength={120} onChange={(e) => setGear(e.target.value)} placeholder="Caña, carrete, línea…" />
        </label>
        <datalist id="gear-suggestions">{gears.map((g) => <option key={g} value={g} />)}</datalist>
        <label className="field">
          Nota
          <textarea rows={3} value={note} onChange={(e) => setNote(e.target.value)} />
        </label>
      </details>

      <label className="check">
        <input type="checkbox" checked={shareExact} aria-describedby="exact-hint" onChange={(e) => setShareExact(e.target.checked)} />
        Compartir ubicación exacta con el grupo
      </label>
      <p className="hint indent" id="exact-hint">Si no la marcas, solo ven una zona de unos 5 km.</p>

      {error && <ErrorText>{error}</ErrorText>}
      <button className="btn block" disabled={!species || saving} aria-describedby={species ? undefined : 'save-hint'}>{saving ? 'Guardando…' : 'Guardar captura'}</button>
      {!species && <p className="hint center" id="save-hint">Elige la especie para poder guardar.</p>}
    </form>
  );
}
