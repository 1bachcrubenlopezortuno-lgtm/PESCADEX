import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../auth/AuthProvider';
import { FATE_LABEL, catchFate } from '../catalog/rules';
import { SPECIES_BY_ID } from '../catalog/catalog';
import { deleteOuting, getOuting, setCatchLocation, listLures, listProfiles, updateOuting } from '../data/api';
import { Avatar } from '../ui/Avatar';
import { moonLabel } from '../weather/moon';
import { conditionLabels } from './conditions';
import { OutingMap } from './OutingMap';
import { OutingScene } from './OutingScene';
import { PastOutingForm } from './PastOutingForm';
import { OUTING_MODE_LABEL, type Catch, type Lure, type Outing, type Profile } from '../data/types';
import { gearLines, recentGear } from '../gear/rods';
import { BackLink, ErrorText, Loading, usePageTitle } from '../ui/basics';
import { DangerAction } from '../ui/DangerAction';
import { Icon } from '../ui/icons';
import { formatDay, formatTime, formatWeight } from '../ui/format';
import { PhotoTile } from '../ui/Photos';
import { samePoint } from '../ui/point';
import { LocationLine } from '../ui/LocationLine';

/** Fotos que no se pudieron subir al apuntar la jornada, por captura. */
export type PhotoFailed = Record<string, { text: string; expected: number }>;

export function OutingPage() {
  const { id = '' } = useParams();
  const { profile } = useAuth();
  const navigate = useNavigate();
  const photoFailed = (useLocation().state as { photoFailed?: PhotoFailed } | null)?.photoFailed ?? {};
  const [data, setData] = useState<{ outing: Outing; catches: Catch[] } | null>(null);
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [lures, setLures] = useState<Lure[]>([]);
  const [error, setError] = useState<string | null>(null);
  usePageTitle(data?.outing.placeName ?? 'Jornada');
  const [editing, setEditing] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    Promise.all([getOuting(id), listProfiles()])
      .then(([d, p]) => {
        setData(d);
        setProfiles(p);
      })
      .catch(() => setError('No se encontró la jornada.'));
    listLures().then(setLures).catch(() => {});
  }, [id, reloadKey]);

  if (error) return <><BackLink to="/cuaderno" /><ErrorText>{error}</ErrorText></>;
  if (!data) return <Loading what="Cargando la jornada…" />;
  const { outing, catches } = data;
  const me = profile!.id;
  const name = (uid: string) => profiles.find((p) => p.id === uid)?.displayName ?? '¿?';
  const isOwner = outing.ownerId === me;
  const isParticipant = isOwner || outing.companionIds.includes(me);
  const othersWithCatches = [...new Set(catches.filter((c) => c.userId !== outing.ownerId).map((c) => c.userId))];
  const fateLabel = (c: Catch) => { const f = catchFate(SPECIES_BY_ID[c.speciesId]); return f && FATE_LABEL[f]; };
  const speciesName = (c: Catch) => SPECIES_BY_ID[c.speciesId]?.commonName ?? c.speciesId;
  const best = catches.reduce<Catch | null>((b, c) => ((c.weightG ?? 0) > (b?.weightG ?? 0) ? c : b), null);
  const used = [...new Set(catches.map((c) => c.bait).filter((b): b is string => Boolean(b)))]
    .map((text) => {
      const mine = catches.filter((c) => c.bait === text);
      return { text, n: mine.length, lure: lures.find((l) => mine.some((c) => c.lureId === l.id)) };
    })
    .sort((a, b) => b.n - a.n);
  const ownCount = catches.length - catches.filter((c) => c.userId !== outing.ownerId).length;

  return (
    <div>
      <BackLink to="/cuaderno" />
      {!editing && (
        <>
          <header className="outing-head">
            <OutingScene mode={outing.mode} conditions={outing.conditions} startedAt={outing.startedAt} />
            <h1>{outing.placeName ?? OUTING_MODE_LABEL[outing.mode]}</h1>
            <p>{formatDay(outing.startedAt)}</p>
            <p className="muted">{outing.endedAt ? `De ${formatTime(outing.startedAt)} a ${formatTime(outing.endedAt)}` : `Desde las ${formatTime(outing.startedAt)}, sin terminar`}</p>
            <ul className="tags" aria-label="Cómo estaba el día">
              {[OUTING_MODE_LABEL[outing.mode], ...conditionLabels(outing.conditions), moonLabel(outing.startedAt)].map((t) => <li key={t} className="tag">{t}</li>)}
            </ul>
          </header>
          {!isOwner && isParticipant && <p className="notice">Jornada de {name(outing.ownerId)}. Estás etiquetado.</p>}
          {outing.pending && <p className="notice">Guardada en el móvil. Se subirá sola cuando haya conexión.</p>}
          {catches.filter((c) => photoFailed[c.id] && c.photoUrls.length < photoFailed[c.id].expected).map((c) => (
            <div key={c.id} className="notice" role="alert">
              <p><strong>La jornada está guardada, pero falta {c.photoUrls.length ? 'alguna' : 'la'} foto de {speciesName(c)}.</strong> {photoFailed[c.id].text}</p>
              <Link to={`/captura/${c.id}`}>Añadir la foto</Link>
            </div>
          ))}
          {outing.note && <p className="lead">{outing.note}</p>}

          <h2>Participantes</h2>
          <ul className="crew">
            {[outing.ownerId, ...outing.companionIds].map((uid) => {
              const p = profiles.find((x) => x.id === uid);
              return p && (
                <li key={uid}><Link to={`/perfil/${uid}`}><Avatar profile={p} size={56} decorative />{uid === me ? 'Tú' : p.displayName}</Link></li>
              );
            })}
          </ul>
        </>
      )}
      {editing && (
        <PastOutingForm
          initial={outing}
          recentGear={recentGear(catches.filter((c) => c.userId === me))}
          friends={profiles.filter((p) => p.id !== outing.ownerId)}
          onCancel={() => setEditing(false)}
          onSave={async (o) => {
            await updateOuting(outing.id, {
              startedAt: o.startedAt,
              endedAt: o.endedAt,
              mode: o.mode,
              note: o.note,
              placeName: o.placeName,
              conditions: o.conditions ?? {},
              gear: o.gear,
              companionIds: o.companionIds,
              location: o.location,
            });
            // Los peces sin punto propio siguen al sitio de la jornada.
            if (o.location && outing.exact && !samePoint(o.location, outing.exact)) {
              for (const c of catches) if (c.userId === me && samePoint(c.exact, outing.exact)) await setCatchLocation(c.id, o.location);
            }
            setEditing(false);
            setReloadKey((k) => k + 1);
          }}
        />
      )}
      {editing && catches.length > 0 && <p className="hint">Aquí se cambia la jornada. Para cambiar un pez, vuelve a ella y pulsa «Editar» debajo de su foto.</p>}
      {!editing && (
        <>
          <h2>{catches.length === 0 ? 'Capturas' : catches.length === 1 ? '1 captura' : `${catches.length} capturas`}</h2>
          {best?.weightG && (
            <Link className="best" data-testid="best" to={`/captura/${best.id}`}>
              <span>La pieza del día</span>
              <strong>{speciesName(best)}</strong>
              <span>{formatWeight(best.weightG)}, {best.userId === me ? 'la sacaste tú' : `la sacó ${name(best.userId)}`}</span>
            </Link>
          )}
          {isParticipant && <Link className="btn block" to={`/registrar?jornada=${outing.id}`}>Añadir captura</Link>}
          {catches.length === 0 && <p className="muted">En blanco: no hay capturas en esta jornada.</p>}
          <ul className="catch-grid">
            {catches.map((c) => {
              const photos = c.photoUrls.filter(Boolean);
              return (
                <li key={c.id}>
                  <Link className="catch-card" to={`/captura/${c.id}`}>
                    {photos.length ? <PhotoTile urls={photos} /> : <span className="no-photo"><Icon name="camara" size={28} />Sin foto</span>}
                    <strong>{speciesName(c)}</strong>
                    <small>{[fateLabel(c), c.weightG && formatWeight(c.weightG), c.userId === me ? 'Tú' : name(c.userId)].filter(Boolean).join(', ')}</small>
                  </Link>
                  {c.userId === me && <Link className="chip catch-edit" to={`/captura/${c.id}?editar`} aria-label={`Editar ${speciesName(c)}`}><Icon name="editar" size={18} />Editar</Link>}
                </li>
              );
            })}
          </ul>

          {used.length > 0 && (
            <>
              <h2 id="used">Con qué se pescó</h2>
              <ul className="rows" aria-labelledby="used">
                {used.map(({ text, n, lure }) => (
                  <li key={text} className="row-link">
                    {lure?.photoUrl && <img className="row-photo" src={lure.photoUrl} alt="" loading="lazy" />}
                    <span className="grow"><strong>{text}</strong></span>
                    <span className="value">{n === 1 ? '1 pez' : `${n} peces`}</span>
                  </li>
                ))}
              </ul>
            </>
          )}

          {outing.gear && (
            <>
              <h2 id="gear">{isOwner ? 'Tu equipo' : `Equipo de ${name(outing.ownerId)}`}</h2>
              <ul className="rows" aria-labelledby="gear">
                {gearLines(outing.gear).map((l) => {
                  const [title, ...rest] = l.split(': ');
                  return <li key={l} className="row-link"><Icon name="cana" /><span className="grow"><strong>{title}</strong>{rest.length > 0 && <small>{rest.join(': ')}</small>}</span></li>;
                })}
              </ul>
            </>
          )}

          <h2>Dónde</h2>
          <p><LocationLine exact={outing.exact} approx={outing.approx} /></p>
          <OutingMap outing={outing} catches={catches} me={me} profiles={profiles} />
        </>
      )}

      {isOwner && !editing && (
        <div className="danger-zone">
          <button className="btn secondary block" onClick={() => setEditing(true)}>Editar jornada</button>
          <DangerAction
            label="Eliminar jornada"
            message={`Se borrará la jornada${ownCount ? (ownCount === 1 ? ' y su captura' : ` y sus ${ownCount} capturas`) : ''}. No se puede deshacer.`}
            blocked={
              othersWithCatches.length
                ? `${othersWithCatches.map(name).join(', ')} ${othersWithCatches.length === 1 ? 'tiene' : 'tienen'} capturas en esta jornada. ${othersWithCatches.length === 1 ? 'Tiene' : 'Tienen'} que eliminarlas antes de que puedas borrarla.`
                : undefined
            }
            onConfirm={async () => {
              await deleteOuting(outing.id);
              navigate('/cuaderno', { replace: true });
            }}
          />
        </div>
      )}
    </div>
  );
}
