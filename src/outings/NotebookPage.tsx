import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthProvider';
import { addCatchPhoto, createCatch, createOuting, listCatches, listOutings, listProfiles } from '../data/api';
import { preparePhoto } from '../data/photo';
import { photoErrorText } from '../data/photoError';
import { OUTING_MODE_LABEL, type Catch, type Outing, type Profile } from '../data/types';
import { recentGear } from '../gear/rods';
import { ErrorText, Loading, Segmented, usePageTitle } from '../ui/basics';
import { formatDayShort, formatTime } from '../ui/format';
import { Icon } from '../ui/icons';
import { tideZone } from './conditions';
import { OutingScene } from './OutingScene';
import type { PhotoFailed } from './OutingPage';
import { PastOutingForm } from './PastOutingForm';
import { StartOutingForm } from './StartOutingForm';
import { isActive, useActiveOuting } from './useActiveOuting';

type Tab = 'mias' | 'etiquetado';
const EMPTY: Record<Tab, string> = {
  mias: 'Todavía no hay jornadas. Empieza una cuando salgas a pescar o apunta una pasada.',
  etiquetado: 'Aquí salen las jornadas de otros en las que te han etiquetado. De momento no hay ninguna.',
};

export function NotebookPage() {
  const { profile } = useAuth();
  const me = profile!.id;
  const { active, loading: loadingActive, start, end } = useActiveOuting();
  usePageTitle('Cuaderno');
  const [loaded, setLoaded] = useState(false);
  const [tab, setTab] = useState<Tab>('mias');
  const [outings, setOutings] = useState<Outing[]>([]);
  const [catches, setCatches] = useState<Catch[]>([]);
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [form, setForm] = useState<'none' | 'start' | 'past'>('none');
  const navigate = useNavigate();
  const uploaded = useRef(new Set<string>()); // al reintentar, no volver a subir la misma foto
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([listOutings({}), listCatches({}), listProfiles()])
      .then(([o, c, p]) => {
        setOutings(o);
        setCatches(c);
        setProfiles(p);
      })
      .catch(() => setError('No se pudo cargar el cuaderno. Revisa la conexión.'))
      .finally(() => setLoaded(true));
  }, [active]);

  const names = useMemo(() => new Map(profiles.map((p) => [p.id, p.displayName])), [profiles]);
  const gears = useMemo(() => recentGear([...outings.filter((o) => o.ownerId === me), ...catches.filter((c) => c.userId === me)]), [outings, catches, me]);
  // Lo más reciente primero: así manda la última jornada y el punto más nuevo de cada sitio.
  const mine = useMemo(() => outings.filter((o) => o.ownerId === me).sort((a, b) => b.startedAt.localeCompare(a.startedAt)), [outings, me]);
  const defaultMode = mine[0]?.mode;
  const places = useMemo(() => mine.flatMap((o) => (o.placeName && o.exact ? [{ name: o.placeName, at: o.exact }] : [])), [mine]);
  const shown = outings.filter((o) => (tab === 'mias' ? o.ownerId === me : o.ownerId !== me && o.companionIds.includes(me)));

  return (
    <div>
      <div className="title-row">
        <h1>Cuaderno</h1>
        <Link className="chip" to="/mapa"><Icon name="mapa" size={20} />Mapa</Link>
      </div>
      {active ? (
        <div className="card active-outing">
          <OutingScene className="banner" mode={active.mode} conditions={active.conditions} startedAt={active.startedAt} />
          <h2>Jornada en curso</h2>
          <p>{active.placeName ?? OUTING_MODE_LABEL[active.mode]}, desde las {formatTime(active.startedAt)}</p>
          <Link className="btn block" to="/registrar">Registrar captura</Link>
          <div className="row">
            <Link className="btn secondary" to={`/jornada/${active.id}`}>Ver jornada</Link>
            <button
              className="btn secondary"
              onClick={() => {
                setError(null);
                end().catch(() => setError('No se pudo terminar la jornada. Inténtalo de nuevo.'));
              }}
            >
              Terminar jornada
            </button>
          </div>
        </div>
      ) : form === 'start' ? (
        <StartOutingForm
          friends={profiles.filter((p) => p.id !== me)}
          recentGear={gears}
          defaultMode={defaultMode}
          onCancel={() => setForm('none')}
          onStart={async (i, at) => {
            await start(i, at);
            setForm('none');
          }}
        />
      ) : null}
      {form === 'past' && (
        <PastOutingForm
          friends={profiles.filter((p) => p.id !== me)}
          recentGear={gears}
          defaultMode={defaultMode}
          places={places}
          onCancel={() => setForm('none')}
          onSave={async (o, fish) => {
            await createOuting(o);
            const photoFailed: PhotoFailed = {};
            for (const f of fish) {
              const id = f.id;
              const location = f.location ?? o.location;
              await createCatch({ id, outingId: o.id, speciesId: f.speciesId, caughtAt: f.caughtAt, weightG: f.weightG, lengthCm: f.lengthCm, bait: f.bait, lureId: f.lureId, gear: f.gear, shareExact: false, location, tideAt: tideZone(o.mode, location) });
              // Si la foto falla, la captura queda guardada sin ella y la jornada lo avisa.
              for (const [i, photo] of f.photos.entries()) {
                const key = `${id}:${i}`;
                if (uploaded.current.has(key)) continue;
                try {
                  await addCatchPhoto(id, await preparePhoto(photo));
                  uploaded.current.add(key);
                } catch (err) {
                  photoFailed[id] = { text: photoErrorText(err), expected: f.photos.length };
                }
              }
            }
            navigate(`/jornada/${o.id}`, { state: { photoFailed } });
          }}
        />
      )}
      {form === 'none' && !loadingActive && (
        <div className="row stack">
          {!active && <button className="btn block" onClick={() => setForm('start')}>Empezar jornada</button>}
          <button className="btn block" onClick={() => setForm('past')}>Apuntar jornada pasada</button>
        </div>
      )}

      <Segmented<Tab> label="Ver jornadas" options={[{ id: 'mias', label: 'Mías' }, { id: 'etiquetado', label: 'Etiquetado' }]} value={tab} onChange={setTab} />
      {error && <ErrorText>{error}</ErrorText>}
      {!loaded && <Loading what="Cargando las jornadas…" />}
      <ul className="rows">
        {shown.map((o) => {
          const n = catches.filter((c) => c.outingId === o.id).length;
          const people = [o.ownerId, ...o.companionIds].map((id) => (id === me ? 'Tú' : (names.get(id) ?? '¿?'))).join(', ');
          return (
            <li key={o.id}>
              <Link className="row-link" to={`/jornada/${o.id}`}>
                <OutingScene className="thumb" mode={o.mode} conditions={o.conditions} startedAt={o.startedAt} />
                <span className="grow">
                  <strong>{o.placeName ?? OUTING_MODE_LABEL[o.mode]}</strong>
                  {o.pending && <small className="queued">Por subir</small>}
                  <small>{formatDayShort(o.startedAt)}{isActive(o) && ', en curso'}</small>
                  <small>{people}</small>
                  <small className={n ? 'got' : undefined}>{n === 0 ? 'En blanco' : `${n} ${n === 1 ? 'captura' : 'capturas'}`}</small>
                </span>
                <Icon name="siguiente" size={18} />
              </Link>
            </li>
          );
        })}
      </ul>
      {loaded && !error && shown.length === 0 && <p className="empty">{EMPTY[tab]}</p>}
    </div>
  );
}
