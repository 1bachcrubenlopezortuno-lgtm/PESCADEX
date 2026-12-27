import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useAuth } from '../auth/AuthProvider';
import { SPECIES_BY_ID } from '../catalog/catalog';
import { listOutings, listProfiles, toGameCatch, updateMyAvatar, updateMyName, uploadMyAvatar } from '../data/api';
import { preparePhoto } from '../data/photo';
import { photoErrorText } from '../data/photoError';
import { Avatar } from '../ui/Avatar';
import type { Outing, Profile } from '../data/types';
import { MyGear } from '../gear/MyGear';
import { levelInfo } from '../game/levels';
import { pescadexProgress, unlockedSpeciesIds } from '../game/pescadex';
import { isValidCatch, totalXp } from '../game/xp';
import { useMyCatches } from '../pescadex/useMyCatches';
import { BackLink, ErrorText, Loading, ProgressBar, usePageTitle } from '../ui/basics';
import { Icon } from '../ui/icons';
import { formatDateTime, formatLength, formatWeight } from '../ui/format';

export function ProfilePage() {
  const { userId } = useParams();
  const { profile: me, signOut, refresh } = useAuth();
  const id = userId ?? me!.id;
  const own = id === me!.id;
  const { catches, loading, error } = useMyCatches(id);
  const [outings, setOutings] = useState<Outing[]>([]);
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState('');
  const [nameError, setNameError] = useState<string | null>(null);
  const [choosing, setChoosing] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [avatarError, setAvatarError] = useState<string | null>(null);

  useEffect(() => {
    listOutings({ userId: id }).then(setOutings).catch(() => setOutings([]));
    listProfiles().then(setProfiles).catch(() => setProfiles([]));
  }, [id]);

  const person = own ? { ...me!, ...(profiles.find((p) => p.id === id) ?? {}) } : profiles.find((p) => p.id === id);
  const myPhotos = own
    ? catches.flatMap((c) => c.photoPaths.map((path, i) => ({ path, url: c.photoUrls[i], speciesId: c.speciesId }))).filter((x) => x.url)
    : [];
  usePageTitle(own ? 'Tu perfil' : (person?.displayName ?? 'Perfil'));
  const game = useMemo(() => catches.map(toGameCatch), [catches]);
  // Las jornadas en las que le etiquetan dan XP, pero no son de su cuaderno.
  const ownOutings = outings.filter((o) => o.ownerId === id).length;
  const tagged = outings.length - ownOutings;
  const xp = totalXp(game, outings.length);
  const lvl = levelInfo(xp);
  const progress = pescadexProgress(unlockedSpeciesIds(game));

  const records = useMemo(() => {
    const best = new Map<string, { weightG: number | null; lengthCm: number | null; catchId: string }>();
    for (const c of catches) {
      if (!isValidCatch(toGameCatch(c))) continue;
      const b = best.get(c.speciesId);
      if (!b || (c.weightG ?? 0) > (b.weightG ?? 0) || (!b.weightG && (c.lengthCm ?? 0) > (b.lengthCm ?? 0))) {
        best.set(c.speciesId, { weightG: c.weightG, lengthCm: c.lengthCm, catchId: c.id });
      }
    }
    return [...best.entries()]
      .filter(([, b]) => b.weightG || b.lengthCm)
      .sort((a, b) => (b[1].weightG ?? 0) - (a[1].weightG ?? 0))
      .slice(0, 5);
  }, [catches]);

  if (!person) return loading ? <Loading what="Cargando el perfil…" /> : <><BackLink to="/ranking" /><h1>Perfil no encontrado</h1></>;

  async function chooseAvatar(path: string | null) {
    setAvatarError(null);
    try {
      await updateMyAvatar(path);
      await refresh();
      setProfiles(await listProfiles());
      setChoosing(false);
    } catch {
      setAvatarError('No se pudo cambiar la foto. Inténtalo de nuevo.');
    }
  }

  async function uploadAvatar(file: File | undefined) {
    if (!file || uploading) return;
    setUploading(true);
    setAvatarError(null);
    try {
      await uploadMyAvatar(await preparePhoto(file), person?.avatarPath ?? null);
      await refresh();
      setProfiles(await listProfiles());
      setChoosing(false);
    } catch (err) {
      setAvatarError(`No se pudo cambiar la foto. ${photoErrorText(err)}`);
    } finally {
      setUploading(false);
    }
  }

  async function saveName() {
    if (!name.trim()) return setNameError('Escribe tu nombre.');
    setNameError(null);
    try {
      await updateMyName(name);
      await refresh();
      setProfiles(await listProfiles());
      setEditing(false);
    } catch {
      setNameError('No se pudo cambiar el nombre. Inténtalo de nuevo.');
    }
  }

  return (
    <div className="profile">
      {!own && <BackLink to="/ranking" />}
      <div className="profile-head">
        <Avatar profile={person} size={88} />
        <div className="grow">
          <h1>{person.displayName}</h1>
          <p className="level">{`Nivel ${lvl.level}, ${lvl.title}`}</p>
        </div>
      </div>
      {error && <ErrorText>{error}</ErrorText>}
      <ProgressBar value={lvl.xpIntoLevel} max={lvl.xpForNext} label={`Experiencia hacia el nivel ${lvl.level + 1}`} />
      <p className="muted">{`${lvl.xpIntoLevel}/${lvl.xpForNext} XP`} para el nivel {lvl.level + 1}</p>

      <dl className="stats">
        <div><dt>Especies</dt><dd>{progress.unlocked}<small>{` de ${progress.total}`}</small></dd></div>
        <div><dt>Capturas</dt><dd>{catches.length}</dd></div>
        <div><dt>Jornadas</dt><dd>{ownOutings}{tagged > 0 && <small> y {tagged} etiquetado</small>}</dd></div>
      </dl>

      {own && !choosing && !editing && (
        <div className="row">
          <button className="btn secondary" onClick={() => setChoosing(true)}>Cambiar foto</button>
          <button className="btn secondary" onClick={() => { setName(person.displayName); setNameError(null); setEditing(true); }}>Cambiar nombre</button>
          {person.avatarPath && <button className="btn secondary" onClick={() => void chooseAvatar(null)}>Quitar foto</button>}
        </div>
      )}
      {!choosing && avatarError && <ErrorText>{avatarError}</ErrorText>}
      {own && editing && (
        <form className="card" onSubmit={(e) => { e.preventDefault(); void saveName(); }}>
          <label className="field">
            Nombre
            <input autoFocus value={name} maxLength={40} autoComplete="nickname" onChange={(e) => setName(e.target.value)} />
          </label>
          {nameError && <ErrorText>{nameError}</ErrorText>}
          <div className="row">
            <button className="btn">Guardar nombre</button>
            <button type="button" className="btn secondary" onClick={() => setEditing(false)}>Cancelar</button>
          </div>
        </form>
      )}
      {own && choosing && (
        <div className="card" style={{ marginTop: 12 }}>
          <h2>Elige tu foto de perfil</h2>
          <div className="photo-input">
            <input id="avatar-file" className="sr-only" type="file" accept="image/*" disabled={uploading} aria-label="Subir una foto" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; void uploadAvatar(f); }} />
            <label htmlFor="avatar-file" className="photo-drop small"><Icon name="camara" /><span role="status">{uploading ? 'Subiendo foto…' : 'Subir una foto'}</span></label>
          </div>
          {myPhotos.length > 0 && <p className="muted">O usa una de tus capturas:</p>}
          {myPhotos.length > 0 && (
            <div className="gallery avatar-choices" role="group" aria-label="Tus fotos">
              {myPhotos.map((ph) => {
                const sp = SPECIES_BY_ID[ph.speciesId]?.commonName ?? 'tu captura';
                return (
                  <button key={ph.path} type="button" className="gallery-item" aria-label={`Usar foto de ${sp}`} onClick={() => void chooseAvatar(ph.path)}>
                    <img src={ph.url} alt="" loading="lazy" />
                  </button>
                );
              })}
            </div>
          )}
          {avatarError && <ErrorText>{avatarError}</ErrorText>}
          <button className="btn secondary" style={{ marginTop: 10 }} onClick={() => setChoosing(false)}>Cancelar</button>
        </div>
      )}

      {own && <MyGear me={id} />}

      <h2>Récords</h2>
      {records.length ? (
        <ul className="rows">
          {records.map(([sid, r]) => (
            <li key={sid}>
              <Link className="row-link" to={`/captura/${r.catchId}`}>
                <span><strong>{SPECIES_BY_ID[sid]?.commonName ?? sid}</strong></span>
                <span className="value">{[r.weightG && formatWeight(r.weightG), r.lengthCm && formatLength(r.lengthCm)].filter(Boolean).join(', ')}</span>
                <Icon name="siguiente" size={18} />
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="muted">Aún no hay récords. Aparecen al apuntar el peso o la medida de una captura.</p>
      )}

      <h2>Últimas capturas</h2>
      {catches.length ? (
        <ul className="rows">
          {catches.slice(0, 10).map((c) => (
            <li key={c.id}>
              <Link className="row-link" to={`/captura/${c.id}`}>
                <span>
                  <strong>{SPECIES_BY_ID[c.speciesId]?.commonName ?? c.speciesId}</strong>
                  <small>{formatDateTime(c.caughtAt)}</small>
                </span>
                {c.photoUrls.length === 0 && <span className="tag">Sin foto</span>}
                <Icon name="siguiente" size={18} />
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="muted">Todavía no hay capturas.</p>
      )}

      <h2>El grupo</h2>
      <ul className="rows">
        {profiles.filter((p) => p.id !== id).map((p) => (
          <li key={p.id}>
            <Link className="row-link" to={`/perfil/${p.id}`}>
              <Avatar profile={p} size={36} decorative />
              <span className="grow">{p.displayName}</span>
              <Icon name="siguiente" size={18} />
            </Link>
          </li>
        ))}
      </ul>

      {own && <button className="btn secondary block signout" onClick={() => void signOut()}>Cerrar sesión</button>}
    </div>
  );
}
