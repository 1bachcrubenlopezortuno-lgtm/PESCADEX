import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useAuth } from '../auth/AuthProvider';
import { SPECIES_BY_ID } from '../catalog/catalog';
import { addCatchPhoto, deleteCatch, deleteCatchPhoto, getCatch, listProfiles } from '../data/api';
import { BackLink, ErrorText, Loading, RarityTag, usePageTitle } from '../ui/basics';
import { DangerAction } from '../ui/DangerAction';
import { Icon } from '../ui/icons';
import { preparePhoto } from '../data/photo';
import { photoErrorText } from '../data/photoError';
import { TIDE } from '../outings/conditions';
import { Social } from '../group/Social';
import { FateTag } from './FateTag';
import { EditCatchForm } from './EditCatchForm';
import type { Catch, Profile } from '../data/types';
import { formatDateTime, formatLength, formatWeight } from '../ui/format';
import { PhotoGallery } from '../ui/Photos';
import { LocationLine } from '../ui/LocationLine';

export function CatchPage() {
  const { id = '' } = useParams();
  const { profile } = useAuth();
  const [c, setC] = useState<Catch | null>(null);
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [params] = useSearchParams();
  const [editing, setEditing] = useState(params.has('editar'));
  const [uploading, setUploading] = useState(false);
  const navigate = useNavigate();

  usePageTitle(c ? (SPECIES_BY_ID[c.speciesId]?.commonName ?? 'Captura') : 'Captura');

  const load = useCallback(() => {
    getCatch(id).then(setC).catch(() => setError('No se encontró la captura.'));
  }, [id]);
  useEffect(() => {
    load();
    listProfiles().then(setProfiles).catch(() => {});
  }, [load]);

  async function addPhoto(files: FileList | null) {
    if (!files?.length || !c) return;
    setUploading(true);
    setError(null);
    try {
      for (const f of Array.from(files)) await addCatchPhoto(c.id, await preparePhoto(f));
      load();
    } catch (err) {
      setError(`No se pudo subir la foto. ${photoErrorText(err)}`);
    } finally {
      setUploading(false);
    }
  }

  if (!c) return error ? <><BackLink to="/cuaderno" /><ErrorText>{error}</ErrorText></> : <Loading what="Cargando la captura…" />;
  const s = SPECIES_BY_ID[c.speciesId];
  const mine = c.userId === profile!.id;
  const author = profiles.find((p) => p.id === c.userId)?.displayName ?? '¿?';

  const photos = c.photoUrls.filter(Boolean);

  return (
    <div>
      <BackLink to={`/jornada/${c.outingId}`} />
      <div className="title-row">
        <h1>{s?.commonName ?? c.speciesId}</h1>
        {mine && !editing && <button type="button" className="chip" aria-label="Editar captura" onClick={() => setEditing(true)}><Icon name="editar" size={20} />Editar</button>}
      </div>
      {s && <p className="tags"><RarityTag rarity={s.rarity} /><FateTag species={s} /></p>}
      {photos.length > 0 && (
        <PhotoGallery urls={photos} alt={`${s?.commonName ?? 'Captura'} de ${author}`} />
      )}
      {c.photoUrls.length === 0 && (
        <p className="notice"><strong>Sin foto</strong>, así que no da XP ni desbloquea la especie.</p>
      )}
      {mine && editing && c.photoPaths.some(Boolean) && (
        <ul className="rows gear-list" aria-label="Fotos de la captura">
          {c.photoPaths.map((path, i) => path && (
            <li key={path} className="lure-row">
              {c.photoUrls[i] && <img className="row-photo" src={c.photoUrls[i]} alt="" />}
              <span className="grow">Foto {i + 1}</span>
              <DangerAction
                quiet
                label={`Eliminar foto ${i + 1}`}
                message={c.photoPaths.length === 1 ? 'Es la única foto: sin ella la captura no da XP ni desbloquea la especie.' : 'Se borrará esta foto. No se puede deshacer.'}
                onConfirm={async () => { await deleteCatchPhoto(c.id, path); load(); }}
              />
            </li>
          ))}
        </ul>
      )}
      {mine && (
        <div className="photo-input">
          <input id="add-photo" className="sr-only" type="file" accept="image/*" multiple disabled={uploading} aria-label="Añadir foto" onChange={(e) => void addPhoto(e.target.files)} />
          <label htmlFor="add-photo" className={`photo-drop${photos.length ? ' small' : ''}`}>
            <Icon name="camara" />
            <span role="status">{uploading ? 'Subiendo foto…' : photos.length ? 'Añadir otra foto' : 'Añadir foto'}</span>
          </label>
        </div>
      )}
      {error && <ErrorText>{error}</ErrorText>}
      {mine && editing && <EditCatchForm value={c} onCancel={() => setEditing(false)} onSaved={() => { setEditing(false); load(); }} />}
      {!(mine && editing) && <dl className="facts">
        <div><dt>Pescador</dt><dd><Link className="inline-link" to={`/perfil/${c.userId}`}>{author}</Link></dd></div>
        <div><dt>Fecha</dt><dd>{formatDateTime(c.caughtAt)}</dd></div>
        {c.tide && <div><dt>Marea</dt><dd>{TIDE[c.tide]}</dd></div>}
        {c.weightG != null && <div><dt>Peso</dt><dd>{formatWeight(c.weightG)}</dd></div>}
        {c.lengthCm != null && <div><dt>Medida</dt><dd>{formatLength(c.lengthCm)}</dd></div>}
        {c.bait && <div><dt>Cebo</dt><dd>{c.bait}</dd></div>}
        {c.gear && <div><dt>Equipo</dt><dd className="lines">{c.gear}</dd></div>}
        {c.note && <div><dt>Nota</dt><dd>{c.note}</dd></div>}
        <div><dt>Sitio</dt><dd><LocationLine exact={c.exact} approx={c.approx} /></dd></div>
      </dl>}
      {c.pending ? <p className="notice">Guardada en el móvil. Se subirá sola cuando haya conexión.</p> : <Social catchId={c.id} catchOwner={c.userId} profiles={profiles} />}
      <p className="row">
        <Link className="btn secondary" to={`/jornada/${c.outingId}`}>Ver la jornada</Link>
        {s && <Link className="btn secondary" to={`/especie/${s.id}`}>Ver la especie</Link>}
      </p>
      {mine && (
        <div className="danger-zone">
          <DangerAction
            label="Eliminar captura"
            message="Se borrará esta captura y sus fotos. No se puede deshacer."
            onConfirm={async () => {
              await deleteCatch(c.id);
              navigate(`/jornada/${c.outingId}`, { replace: true });
            }}
          />
        </div>
      )}
    </div>
  );
}
