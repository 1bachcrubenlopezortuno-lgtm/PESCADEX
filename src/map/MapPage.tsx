import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthProvider';
import { SPECIES_BY_ID } from '../catalog/catalog';
import { createSpot, deleteSpot, listCatches, listOutings, listProfiles, listSpots } from '../data/api';
import type { Catch, LatLng, Outing, Profile, Spot } from '../data/types';
import { BackLink, ErrorText, Segmented, usePageTitle } from '../ui/basics';
import { ChipChoice } from '../ui/ChipChoice';
import { DangerAction } from '../ui/DangerAction';
import { formatWeight } from '../ui/format';
import { Icon } from '../ui/icons';
import { MapPicker } from '../ui/MapPicker';
import { MapView, type Pin } from './MapView';
import base from './spots.json';
import { ownPlaces, visitedSpots, type Place } from './visits';

type Layer = 'sitios' | 'mias' | 'grupo';

function SpotForm({ onSaved, onCancel }: { onSaved(): void; onCancel(): void }) {
  const id = useRef(crypto.randomUUID());
  const [name, setName] = useState('');
  const [water, setWater] = useState<Spot['water']>('mar');
  const [note, setNote] = useState('');
  const [at, setAt] = useState<LatLng | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function save(e: FormEvent) {
    e.preventDefault();
    if (!name.trim()) return setError('Ponle un nombre al sitio.');
    if (!at) return setError('Marca el sitio en el mapa.');
    setBusy(true);
    setError(null);
    try {
      await createSpot({ id: id.current, name, water, note, location: at });
      onSaved();
    } catch {
      setError('No se pudo guardar el sitio. Revisa la conexión e inténtalo de nuevo.');
      setBusy(false);
    }
  }

  return (
    <form className="card" onSubmit={save} noValidate>
      <h2>Sitio nuevo</h2>
      <p className="notice">Lo verá todo el grupo con su punto exacto. No pongas aquí tu pesquero secreto.</p>
      <label className="field">
        Nombre
        <input autoFocus value={name} maxLength={60} onChange={(e) => setName(e.target.value)} />
      </label>
      <ChipChoice label="Tipo" options={{ mar: 'Mar', dulce: 'Agua dulce' }} value={water} onChange={(v) => v && setWater(v)} />
      <label className="field">
        Qué hay que saber
        <input value={note} maxLength={300} placeholder="Acceso, qué se pesca, mejor hora…" onChange={(e) => setNote(e.target.value)} />
      </label>
      <MapPicker value={at} onChange={setAt} />
      {error && <ErrorText>{error}</ErrorText>}
      <div className="row">
        <button className="btn" disabled={busy}>{busy ? 'Guardando…' : 'Guardar sitio'}</button>
        <button type="button" className="btn secondary" onClick={onCancel}>Cancelar</button>
      </div>
    </form>
  );
}

const placeDetail = (p: Place) => `Has pescado aquí${p.outings > 1 ? ` ${p.outings} veces` : ''}${p.approx ? ', zona de unos 5 km' : ''}`;

export function MapPage() {
  const me = useAuth().profile!.id;
  const navigate = useNavigate();
  usePageTitle('Mapa');
  const [layer, setLayer] = useState<Layer>('sitios');
  const [catches, setCatches] = useState<Catch[]>([]);
  const [outings, setOutings] = useState<Outing[]>([]);
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [own, setOwn] = useState<Spot[]>([]);
  const [focus, setFocus] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const top = useRef<HTMLDivElement>(null);

  const loadSpots = useCallback(() => void listSpots().then(setOwn).catch(() => {}), []);
  useEffect(() => {
    loadSpots();
    Promise.all([listCatches({}), listOutings({}), listProfiles()])
      .then(([c, o, p]) => {
        setCatches(c);
        setOutings(o);
        setProfiles(p);
      })
      .catch(() => setError('No se pudieron cargar las capturas. Revisa la conexión.'));
  }, [loadSpots]);

  const spots = useMemo(() => [...own, ...(base as Spot[])], [own]);
  const visited = useMemo(() => visitedSpots(spots, outings, me), [spots, outings, me]);
  const places = useMemo(() => ownPlaces(spots, outings, me), [spots, outings, me]);
  const total = visited.size + places.length;
  const name = useCallback((id: string) => profiles.find((p) => p.id === id)?.displayName ?? 'Alguien', [profiles]);

  const pins = useMemo((): Pin[] => {
    if (layer === 'sitios') return [
      ...spots.map((s) => ({ id: s.id, lat: s.lat, lng: s.lng, label: s.name, detail: `${visited.has(s.id) ? 'Visitado. ' : ''}${s.note}`, been: visited.has(s.id), color: visited.has(s.id) ? '#dff55e' : '#ff7f50' })),
      ...places.map((p) => ({ id: p.id, lat: p.lat, lng: p.lng, label: p.name, detail: placeDetail(p), been: true, color: '#dff55e', area: p.approx ? 2800 : undefined })),
    ];
    return catches
      .filter((c) => (c.userId === me) === (layer === 'mias'))
      .flatMap((c) => {
        const p = c.exact ?? c.approx;
        if (!p) return [];
        const label = SPECIES_BY_ID[c.speciesId]?.commonName ?? 'Captura';
        const detail = [layer === 'grupo' && name(c.userId), c.weightG && formatWeight(c.weightG), !c.exact && 'zona de unos 5 km'].filter(Boolean).join(', ');
        return [{ ...p, id: c.id, label, detail, color: layer === 'mias' ? '#dff55e' : '#7cc8ff', area: c.exact ? undefined : 2800, href: `/captura/${c.id}` }];
      });
  }, [layer, spots, places, visited, catches, me, name]);

  function show(id: string) {
    setFocus(null);
    requestAnimationFrame(() => setFocus(id));
    top.current?.scrollIntoView({ block: 'start' });
  }

  return (
    <div>
      <BackLink to="/grupo" />
      <h1>Mapa</h1>
      <Segmented<Layer> label="Qué ver" options={[{ id: 'sitios', label: 'Sitios' }, { id: 'mias', label: 'Mis capturas' }, { id: 'grupo', label: 'Del grupo' }]} value={layer} onChange={(l) => { setFocus(null); setLayer(l); }} />
      <div ref={top}><MapView pins={pins} focus={focus} onOpen={navigate} /></div>
      {error && <ErrorText>{error}</ErrorText>}
      {layer === 'sitios' ? (
        <>
          <ul className="legend" aria-label="Colores del mapa">
            <li><span className="dot been" />Has pescado aquí</li>
            <li><span className="dot" />Por visitar</li>
          </ul>
          <p>Has pescado en <strong>{total}</strong> {total === 1 ? 'sitio' : 'sitios'} y tienes {spots.length - visited.size} por visitar. Se marcan solos al hacer una jornada con ubicación.</p>
          {adding ? <SpotForm onCancel={() => setAdding(false)} onSaved={() => { setAdding(false); loadSpots(); }} /> : <button className="btn block" onClick={() => setAdding(true)}>Añadir un sitio</button>}
          <p className="notice">Los puntos son orientativos. Antes de ir, comprueba si se puede pescar: hay zonas protegidas, vedas y playas con horario.</p>
          <ul className="rows">
            {places.map((p) => (
              <li key={p.id} data-testid="own-place">
                <button type="button" className="row-link" onClick={() => show(p.id)}>
                  <span><strong>{p.name}</strong><small>{placeDetail(p)}</small></span>
                  <span className="tag win"><Icon name="ok" size={16} />Visitado</span>
                </button>
              </li>
            ))}
            {spots.map((s) => (
              <li key={s.id} data-testid={`spot-${s.id}`}>
                <button type="button" className="row-link" onClick={() => show(s.id)}>
                  <span>
                    <strong>{s.name}</strong>
                    <small>{s.note}</small>
                    {s.createdBy && <small>{s.createdBy === me ? 'Lo añadiste tú' : `Lo añadió ${name(s.createdBy)}`}</small>}
                  </span>
                  {visited.has(s.id) && <span className="tag win"><Icon name="ok" size={16} />Visitado</span>}
                </button>
                {s.createdBy === me && (
                  <DangerAction quiet label={`Eliminar ${s.name}`} message="Se quitará del mapa de todo el grupo." onConfirm={async () => { await deleteSpot(s.id); loadSpots(); }} />
                )}
              </li>
            ))}
          </ul>
        </>
      ) : (
        <>
          <p className="muted">{layer === 'mias' ? 'Tus puntos exactos solo los ves tú, salvo los que hayas compartido.' : 'De los demás ves una zona de unos 5 km, o el punto exacto si lo han compartido.'}</p>
          {pins.length === 0 && !error && <p className="empty">No hay capturas con ubicación.</p>}
          <ul className="rows">
            {pins.map((p) => (
              <li key={p.id}>
                <button type="button" className="row-link" onClick={() => show(p.id)}>
                  <span><strong>{p.label}</strong><small>{p.detail}</small></span>
                  <Icon name="sitio" size={20} />
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
