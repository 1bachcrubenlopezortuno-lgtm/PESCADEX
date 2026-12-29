import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../auth/AuthProvider';
import { FateTag } from '../catches/FateTag';
import { SPECIES_BY_ID } from '../catalog/catalog';
import { useCatalog } from '../catalog/CatalogProvider';
import { listCatches, listComments, listOutings, listProfiles, listReactions } from '../data/api';
import type { Catch, Comment, Outing, Profile, Reaction } from '../data/types';
import { OutingScene } from '../outings/OutingScene';
import { Avatar } from '../ui/Avatar';
import { ErrorText, Loading, RarityTag, usePageTitle } from '../ui/basics';
import { formatWeight, timeAgo } from '../ui/format';
import { PhotoTile } from '../ui/Photos';
import { Icon } from '../ui/icons';
import { buildFeed } from './feed';
import { ReactionBar } from './ReactionBar';

const PAGE = 15;

export function GroupPage() {
  const me = useAuth().profile!.id;
  usePageTitle('Grupo');
  useCatalog();
  const [data, setData] = useState<{ catches: Catch[]; outings: Outing[]; profiles: Profile[]; comments: Comment[] } | null>(null);
  const [reactions, setReactions] = useState<Reaction[]>([]);
  const [shown, setShown] = useState(PAGE);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // Los comentarios y reacciones son un extra: si fallan, las novedades se ven igual.
    Promise.all([listCatches({}), listOutings({}), listProfiles(), listComments().catch(() => [])])
      .then(([catches, outings, profiles, comments]) => setData({ catches, outings, profiles, comments }))
      .catch(() => setError('No se pudieron cargar las novedades. Revisa la conexión.'));
    listReactions().then(setReactions).catch(() => {});
  }, []);

  const feed = useMemo(() => (data ? buildFeed(data.catches, data.outings) : []), [data]);
  const person = (id: string) => data?.profiles.find((p) => p.id === id);
  const name = (id: string) => (id === me ? 'Tú' : (person(id)?.displayName ?? 'Alguien'));

  return (
    <div>
      <h1>Grupo</h1>
      <nav className="group-links" aria-label="Del grupo">
        <Link to="/ranking"><Icon name="ranking" />Ranking</Link>
        <Link to="/mapa"><Icon name="mapa" />Mapa</Link>
      </nav>
      <h2>Novedades</h2>
      {error && <ErrorText>{error}</ErrorText>}
      {!data && !error && <Loading what="Cargando las novedades…" />}
      {data && feed.length === 0 && <p className="empty">Aún no hay nada. La primera captura del grupo saldrá aquí.</p>}
      <ol className="feed">
        {feed.slice(0, shown).map((item) => {
          if (item.type === 'blank') {
            const o = item.outing;
            const people = [o.ownerId, ...o.companionIds];
            return (
              <li key={o.id} data-testid="feed-item">
                <Link className="feed-blank" to={`/jornada/${o.id}`}>
                  <OutingScene className="thumb" mode={o.mode} conditions={o.conditions} startedAt={o.startedAt} />
                  <span className="grow">
                    <strong>{people.map(name).join(', ')}</strong> {people.length > 1 ? (people.includes(me) ? 'volvisteis' : 'volvieron') : o.ownerId === me ? 'volviste' : 'volvió'} en blanco{o.placeName && ` de ${o.placeName}`}
                    <small>{timeAgo(item.at)}</small>
                  </span>
                </Link>
              </li>
            );
          }
          const c = item.catch;
          const s = SPECIES_BY_ID[c.speciesId];
          const p = person(c.userId);
          const photos = c.photoUrls.filter(Boolean);
          const n = data!.comments.filter((x) => x.catchId === c.id).length;
          return (
            <li key={c.id} data-testid="feed-item" className="feed-item">
              <div className="feed-head">
                {p && <Avatar profile={p} size={44} decorative />}
                <p className="grow">
                  <Link className="feed-who" to={`/perfil/${c.userId}`}>{name(c.userId)}</Link>
                  <small>{timeAgo(item.at)}{item.outing?.placeName && `, en ${item.outing.placeName}`}</small>
                </p>
              </div>
              <Link className="feed-body" to={`/captura/${c.id}`}>
                {photos.length > 0 && <PhotoTile urls={photos} />}
                <span className="feed-title">
                  <strong>{s?.commonName ?? c.speciesId}</strong>
                  {c.weightG && <span>{formatWeight(c.weightG)}</span>}
                </span>
              </Link>
              <p className="tags">
                {s && <RarityTag rarity={s.rarity} />}
                <FateTag species={s} />
                {item.first && <span className="tag win">Especie nueva</span>}
                {item.record && <span className="tag win">Récord personal</span>}
                {c.pending && <span className="tag warn">Por subir</span>}
              </p>
              {!c.pending && (
                <div className="feed-actions">
                  <ReactionBar catchId={c.id} reactions={reactions} profiles={data!.profiles} onChange={setReactions} />
                  <Link className="chip" to={`/captura/${c.id}`}><Icon name="comentario" size={20} />{n === 0 ? 'Comentar' : n === 1 ? '1 comentario' : `${n} comentarios`}</Link>
                </div>
              )}
            </li>
          );
        })}
      </ol>
      {feed.length > shown && <button className="btn secondary block" onClick={() => setShown((n) => n + PAGE)}>Ver más</button>}
    </div>
  );
}
