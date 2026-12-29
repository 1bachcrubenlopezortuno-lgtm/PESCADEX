import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useAuth } from '../auth/AuthProvider';
import type { Species } from '../catalog/types';
import { addCatchPhoto, createCatch, getOuting, listOutings, toGameCatch } from '../data/api';
import { preparePhoto } from '../data/photo';
import { photoErrorText } from '../data/photoError';
import type { LatLng, Outing } from '../data/types';
import { levelInfo } from '../game/levels';
import { catchXpEvents, totalXp, type GameCatch } from '../game/xp';
import { tideZone } from '../outings/conditions';
import { useActiveOuting } from '../outings/useActiveOuting';
import { useMyCatches } from '../pescadex/useMyCatches';
import { FATE_LABEL, catchFate } from '../catalog/rules';
import { SPECIES_BY_ID } from '../catalog/catalog';
import { ErrorText, usePageTitle } from '../ui/basics';
import { toLocalInput } from '../ui/format';
import { MeasureFields, measureInvalid, toGrams, toNumber } from '../ui/MeasureFields';
import { PhotoInput } from '../ui/PhotoInput';
import { BaitPicker, NO_BAIT, type Bait } from '../lures/BaitPicker';
import { CatchSpot } from './CatchSpot';
import { SpeciesPicker } from './SpeciesPicker';
import { GearPicker } from '../gear/GearPicker';
import { inheritedGear, recentGear } from '../gear/rods';
import { useGeolocation } from './useGeolocation';

interface Result {
  catchId: string;
  messages: string[];
  warnings: string[];
}

export function RegisterPage() {
  const { profile } = useAuth();
  const me = profile!.id;
  const { active: own, tagged, start } = useActiveOuting();
  const active = own ?? tagged;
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
  const pastOuting = target !== null && target.id !== own?.id && target.id !== tagged?.id;

  const [catchId, setCatchId] = useState(() => crypto.randomUUID());
  const [files, setFiles] = useState<File[]>([]);
  const [species, setSpecies] = useState<Species | null>(() => SPECIES_BY_ID[params.get('especie') ?? ''] ?? null);
  const fate = catchFate(species ?? undefined);
  const [weight, setWeight] = useState('');
  const [length, setLength] = useState('');
  const [bait, setBait] = useState<Bait>(NO_BAIT);
  // Mientras no lo toques, se propone el de tu jornada.
  const [gearInput, setGear] = useState<string | null>(null);
  const outingNow = target ?? active;
  const gear = gearInput ?? (outingNow?.ownerId === me ? inheritedGear(outingNow.gear) : '');
  const [note, setNote] = useState('');
  const [shareExact, setShareExact] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const savingRef = useRef(false);
  const [spot, setSpot] = useState<LatLng | null>(null);
  const [here, setHere] = useState<LatLng | null>(null);
  const locationRef = useRef<Promise<LatLng | null> | null>(null);

  useEffect(() => {
    locationRef.current = targetId ? null : request();
    void locationRef.current?.then(setHere, () => {});
  }, [request, catchId, targetId]);

  function reset() {
    setCatchId(crypto.randomUUID());
    setFiles([]);
    setSpecies(null);
    setWeight('');
    setLength('');
    setBait(NO_BAIT);
    setGear(null);
    setNote('');
    setSpot(null);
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
      const location = spot ?? (pastOuting ? (target?.exact ?? null) : ((await locationRef.current) ?? null));
      const outing = target ?? active ?? (await start({ mode: 'otra', companionIds: [], shareExact: false }, location));
      const newOuting = !myOutings.some((o) => o.id === outing.id);
      const caughtAt = pastOuting && caughtAtInput ? new Date(caughtAtInput).toISOString() : new Date().toISOString();
      const weightG = toGrams(weight);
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
        tideAt: tideZone(outing.mode, location ?? outing.exact ?? outing.approx),
      });

      let uploaded = 0;
      const warnings: string[] = [];
      try {
        for (const f of files) {
          await addCatchPhoto(catchId, await preparePhoto(f));
          uploaded++;
        }
      } catch (err) {
        warnings.push(`La captura se guardó, pero no se pudo subir la foto. ${photoErrorText(err)} Añádela después desde la captura.`);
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
      setError(err instanceof Error && err.message === 'protected_species' ? 'Para registrar especies prohibidas falta la actualización 10 en Supabase.' : 'No se pudo guardar la captura. Revisa la conexión e inténtalo de nuevo.');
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
        {species && <p>{species.commonName}{fate && `, ${FATE_LABEL[fate].toLowerCase()}`}</p>}
        {result.warnings.map((w) => <p key={w} className="notice">{w}</p>)}
        <Link className="btn block" to={`/captura/${result.catchId}`}>Ver captura</Link>
        <button className="btn secondary block" onClick={reset}>Registrar otra</button>
      </div>
    );
  }

  return (
    <form onSubmit={save} noValidate>
      <h1>Registrar captura</h1>
      <p className="muted">
        {target
          ? `Se añadirá a la jornada del ${new Date(target.startedAt).toLocaleDateString('es-ES', { day: 'numeric', month: 'long' })}.`
          : active
            ? own ? 'Se añadirá a tu jornada en curso.' : 'Se añadirá a la jornada en curso en la que estás etiquetado.'
            : 'Se creará una jornada nueva para esta captura.'}
      </p>

      <PhotoInput label="Fotos" multiple files={files} onChange={setFiles} />
      <SpeciesPicker value={species} onChange={setSpecies} />
      <MeasureFields weight={weight} length={length} onWeight={setWeight} onLength={setLength} />
      <BaitPicker value={bait} onChange={setBait} />
      <GearPicker single value={gear} onChange={setGear} recent={recentGear(myCatches)} />

      {pastOuting && (
        <label className="field">
          Día y hora de la captura
          <input type="datetime-local" value={caughtAtInput} onChange={(e) => setCaughtAtInput(e.target.value)} />
        </label>
      )}

      <CatchSpot
        key={catchId}
        value={spot}
        onChange={setSpot}
        center={here ?? outingNow?.exact ?? outingNow?.approx}
        fallback={pastOuting ? 'Si no lo marcas, se usa el sitio de la jornada.' : 'Si no lo marcas, se usa tu ubicación actual.'}
      />

      <details className="more">
        <summary>Nota</summary>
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
