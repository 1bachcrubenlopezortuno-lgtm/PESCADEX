import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../auth/AuthProvider';
import { SPECIES_BY_ID } from '../catalog/catalog';
import { addCatchPhoto, deleteCatch, getCatch, listProfiles } from '../data/api';
import { BackLink, ErrorText, Loading, RarityTag, usePageTitle } from '../ui/basics';
import { DangerAction } from '../ui/DangerAction';
import { Icon } from '../ui/icons';
import { preparePhoto } from '../data/photo';
import { photoErrorText } from '../data/photoError';
import { Social } from '../group/Social';
import { EditCatchForm } from './EditCatchForm';
import type { Catch, Profile } from '../data/types';
import { formatDateTime, formatLength, formatWeight } from '../ui/format';
import { LocationLine } from '../ui/LocationLine';

export function CatchPage() {
  const { id = '' } = useParams();
  const { profile } = useAuth();
  const [c, setC] = useState<Catch | null>(null);
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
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
      <h1>{s?.commonName ?? c.speciesId}</h1>
      {s && <p className="tags"><RarityTag rarity={s.rarity} /></p>}
      {photos.length > 0 && (
        <div className="photos">
          {photos.map((u, i) => <img key={u} src={u} alt={`${s?.commonName ?? 'Captura'} de ${author}${photos.length > 1 ? `, foto ${i + 1} de ${photos.length}` : ''}`} />)}
        </div>
      )}
      {c.photoUrls.length === 0 && (
        <p className="notice"><strong>Sin foto</strong>, así que no da XP ni desbloquea la especie.</p>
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
      {editing && <EditCatchForm value={c} onCancel={() => setEditing(false)} onSaved={() => { setEditing(false); load(); }} />}
      {!editing && <dl className="facts">
        <div><dt>Pescador</dt><dd><Link className="inline-link" to={`/perfil/${c.userId}`}>{author}</Link></dd></div>
        <div><dt>Fecha</dt><dd>{formatDateTime(c.caughtAt)}</dd></div>
        {c.weightG != null && <div><dt>Peso</dt><dd>{formatWeight(c.weightG)}</dd></div>}
        {c.lengthCm != null && <div><dt>Medida</dt><dd>{formatLength(c.lengthCm)}</dd></div>}
        {c.bait && <div><dt>Cebo</dt><dd>{c.lureId ? <Link className="inline-link" to="/salon">{c.bait}</Link> : c.bait}</dd></div>}
        {c.gear && <div><dt>Equipo</dt><dd>{c.gear}</dd></div>}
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
          {!editing && <button className="btn secondary block" onClick={() => setEditing(true)}>Editar captura</button>}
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
