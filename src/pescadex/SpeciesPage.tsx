import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useAuth } from '../auth/AuthProvider';
import { SPECIES_BY_ID, speciesNumber } from '../catalog/catalog';
import { useCatalog } from '../catalog/CatalogProvider';
import { listProfiles, toGameCatch } from '../data/api';
import type { Profile } from '../data/types';
import { isValidCatch } from '../game/xp';
import { formatLength, formatWeight, monthsLabel } from '../ui/format';
import { SpeciesRules } from './SpeciesRules';
import { SpeciesGuide } from '../guide/SpeciesGuide';
import { PROTECTED_TIPS } from '../guide/speciesTips';
import { BackLink, ErrorText, RarityTag, usePageTitle } from '../ui/basics';
import { Icon } from '../ui/icons';
import { SpeciesArt } from './SpeciesArt';
import { useCatches } from './useMyCatches';

export function SpeciesPage() {
  const { id = '' } = useParams();
  const { profile } = useAuth();
  useCatalog();
  const species = SPECIES_BY_ID[id];
  const { catches, loading, error } = useCatches({});
  usePageTitle(species?.commonName ?? 'Especie');
  const [profiles, setProfiles] = useState<Profile[]>([]);
  useEffect(() => {
    listProfiles().then(setProfiles).catch(() => setProfiles([]));
  }, []);

  const valid = useMemo(
    () => catches.filter((c) => c.speciesId === id && isValidCatch(toGameCatch(c))),
    [catches, id],
  );
  if (!species) return <><h1>Especie no encontrada</h1><Link className="btn" to="/">Ir a la Pescadex</Link></>;

  const mine = valid.filter((c) => c.userId === profile!.id);
  const unlocked = mine.length > 0;
  const locked = species.legal === 'protegida';
  const accidental = PROTECTED_TIPS[species.id];
  const maxWeight = Math.max(0, ...mine.map((c) => c.weightG ?? 0));
  const maxLength = Math.max(0, ...mine.map((c) => c.lengthCm ?? 0));
  const gallery = valid.flatMap((c) => c.photoUrls.filter(Boolean).map((url) => ({ url, c })));
  const heroPhoto = mine.flatMap((c) => c.photoUrls.filter(Boolean))[0];

  const nameOf = (uid?: string) => profiles.find((p) => p.id === uid)?.displayName;
  // Quién del grupo la tiene y cuántas veces, sin repetir nombres.
  const holders = profiles.map((p) => ({ p, n: valid.filter((c) => c.userId === p.id).length })).filter((h) => h.n > 0).sort((a, b) => b.n - a.n);

  return (
    <div className="species-page" style={{ ['--rc' as string]: `var(--r-${species.rarity})` }}>
      <BackLink to="/" />
      <div className={`species-hero${unlocked ? ' unlocked' : ''}`}>
        <div className="hero-art"><SpeciesArt species={species} revealed={unlocked} photoUrl={heroPhoto} /></div>
        <div>
          <p className="hint">{speciesNumber(species.id)}</p>
          <h1>{species.commonName}</h1>
          {species.scientificName && <p className="muted"><em lang="la">{species.scientificName}</em></p>}
          <p className="tags">
            <RarityTag rarity={species.rarity} />
            {species.habitats.map((h) => <span key={h} className="tag">{h === 'mar' ? 'Mar' : 'Agua dulce'}</span>)}
          </p>
        </div>
      </div>

      {species.legal !== 'libre' && (
        <div className={`card legal ${species.legal}`}>
          <p className="legal-title">
            <Icon name={locked ? 'candado' : 'aviso'} size={20} />
            <strong>{locked ? 'No se puede pescar' : 'Especie regulada'}</strong>
          </p>
          <p>{species.legalNote}</p>
        </div>
      )}

      <p className="lead">{species.description}</p>
      <dl className="facts">
        {!PROTECTED_TIPS[species.id] && <div><dt>Mejor época</dt><dd>{monthsLabel(species.bestMonths)}</dd></div>}
        <div><dt>Dónde</dt><dd>{species.zones}</dd></div>
        <div><dt>Familia</dt><dd>{species.group}</dd></div>
        {species.createdBy && <div><dt>Añadida por</dt><dd>{nameOf(species.createdBy) ?? 'alguien del grupo'}</dd></div>}
      </dl>

      {!unlocked && !loading && <Link className={`btn block${accidental ? ' secondary' : ''}`} to={`/registrar?especie=${species.id}`}>{accidental ? 'Me ha caído sin querer' : 'La he pescado'}</Link>}
      {error && <ErrorText>{error}</ErrorText>}

      <SpeciesRules species={species} />
      <SpeciesGuide speciesId={species.id} />

      {unlocked && (
        <>
          <h2>Mis capturas</h2>
          {(maxWeight > 0 || maxLength > 0) && (
            <p>Tu récord: <strong>{[maxWeight && formatWeight(maxWeight), maxLength && formatLength(maxLength)].filter(Boolean).join(', ')}</strong></p>
          )}
          <ul className="rows">
            {mine.map((c) => (
              <li key={c.id}>
                <Link className="row-link" to={`/captura/${c.id}`}>
                  <span>{new Date(c.caughtAt).toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' })}</span>
                  {c.weightG && <span className="value">{formatWeight(c.weightG)}</span>}
                  <Icon name="siguiente" size={18} />
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}

      <h2>Fotos del grupo</h2>
      {gallery.length ? (
        <ul className="gallery">
          {gallery.map(({ url, c }) => {
            const who = nameOf(c.userId) ?? 'Alguien';
            return (
              <li key={url}>
                <Link to={`/captura/${c.id}`} className="gallery-item">
                  <img src={url} alt={`${species.commonName} de ${who}`} loading="lazy" />
                  <span aria-hidden="true">{who}{c.weightG ? `, ${formatWeight(c.weightG)}` : ''}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      ) : (
        !loading && <p className="muted">Nadie ha subido todavía una foto de esta especie.</p>
      )}

      {holders.length > 0 && (
        <>
          <h2>Quién la tiene</h2>
          <ul className="rows">
            {holders.map(({ p, n }) => (
              <li key={p.id}>
                <Link className="row-link" to={`/perfil/${p.id}`}>
                  <span>{p.displayName}</span>
                  <span className="value">{n === 1 ? '1 captura' : `${n} capturas`}</span>
                  <Icon name="siguiente" size={18} />
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
