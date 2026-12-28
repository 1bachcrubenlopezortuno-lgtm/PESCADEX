import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useAuth } from '../auth/AuthProvider';
import { normalizeName } from '../catalog/catalog';
import { useCatalog } from '../catalog/CatalogProvider';
import { RARITIES, RARITY_LABEL, type Habitat, type Rarity } from '../catalog/types';
import { listOutings, toGameCatch } from '../data/api';
import { levelInfo } from '../game/levels';
import { isValidCatch, totalXp } from '../game/xp';
import { pescadexProgress, unlockedSpeciesIds } from '../game/pescadex';
import { Avatar } from '../ui/Avatar';
import { ErrorText, ProgressBar, Segmented, usePageTitle } from '../ui/basics';
import { Icon } from '../ui/icons';
import { SpeciesCard } from './SpeciesCard';
import { useMyCatches } from './useMyCatches';

type Status = 'todas' | 'capturadas' | 'pendientes';
const STATUS: { id: Status; label: string }[] = [
  { id: 'todas', label: 'Todas' },
  { id: 'capturadas', label: 'Capturadas' },
  { id: 'pendientes', label: 'Pendientes' },
];

export function PescadexPage() {
  const { profile } = useAuth();
  const { catches, loading, error } = useMyCatches(profile!.id);
  const { species: SPECIES } = useCatalog();
  usePageTitle('Pescadex');
  // Los filtros van en la dirección: así siguen puestos al volver de una ficha.
  const [params, setParams] = useSearchParams();
  const q = params.get('q') ?? '';
  const habitat = params.get('medio') as Habitat | null;
  const rarity = (params.get('rareza') ?? '') as Rarity | '';
  const status = (params.get('estado') ?? 'todas') as Status;
  const active = (habitat ? 1 : 0) + (rarity ? 1 : 0);
  const [showFilters, setShowFilters] = useState(active > 0);
  const setFilter = (key: string, value: string | null) =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (value) next.set(key, value);
        else next.delete(key);
        return next;
      },
      { replace: true },
    );

  const [outingCount, setOutingCount] = useState(0);
  useEffect(() => {
    listOutings({ userId: profile!.id }).then((o) => setOutingCount(o.length)).catch(() => {});
  }, [profile]);

  const game = useMemo(() => catches.map(toGameCatch), [catches]);
  const unlocked = useMemo(() => unlockedSpeciesIds(game), [game]);
  const progress = pescadexProgress(unlocked);
  // Tu mejor foto de cada especie: la de la pieza más pesada (o la más reciente).
  const photos = useMemo(() => {
    const best = new Map<string, { url: string; w: number }>();
    for (const c of catches) {
      const url = c.photoUrls.find(Boolean);
      if (!url || !isValidCatch(toGameCatch(c))) continue;
      const w = c.weightG ?? 0;
      const b = best.get(c.speciesId);
      if (!b || w > b.w) best.set(c.speciesId, { url, w });
    }
    return best;
  }, [catches]);
  const lvl = levelInfo(totalXp(game, outingCount));

  const needle = normalizeName(q);
  const visible = SPECIES.filter(
    (s) =>
      (!needle || normalizeName(s.commonName).includes(needle) || normalizeName(s.scientificName).includes(needle)) &&
      (!habitat || s.habitats.includes(habitat)) &&
      (!rarity || s.rarity === rarity) &&
      (status === 'todas' || (status === 'capturadas' ? unlocked.has(s.id) : !unlocked.has(s.id) && s.legal !== 'protegida')),
  );

  return (
    <div>
      <header className="pescadex-header">
        <div className="who">
          <h1>Pescadex</h1>
          <p className="level">{`Nivel ${lvl.level}, ${lvl.title}`}</p>
        </div>
        <Link to="/perfil" className="avatar-link" aria-label="Tu perfil"><Avatar profile={profile!} size={48} /></Link>
      </header>
      <div className="progress" aria-busy={loading}>
        <p className="progress-count">
          {loading ? <span className="skeleton line" /> : <><strong>{progress.unlocked}</strong>{` de ${progress.total} especies`}</>}
        </p>
        <ProgressBar value={progress.unlocked} max={progress.total} label="Especies capturadas" />
      </div>
      {error && <ErrorText>{error}</ErrorText>}
      <Link to="/guia" className="guide-entry">
        <Icon name="guia" size={26} />
        <span><strong>Guía de pesca</strong><small>Nudos, montajes, cebos y consejos</small></span>
        <Icon name="siguiente" size={18} />
      </Link>

      <div className="finder" role="search">
        <div className="search">
          <Icon name="buscar" size={20} />
          <input type="search" aria-label="Buscar en la Pescadex" placeholder="Buscar pez" value={q} autoComplete="off" enterKeyHint="search" onChange={(e) => setFilter('q', e.target.value)} />
        </div>
        <button type="button" className="chip" aria-expanded={showFilters} aria-controls="filtros" onClick={() => setShowFilters((v) => !v)}>
          <Icon name="filtros" size={20} />
          Filtros{active > 0 && ` (${active})`}
        </button>
      </div>
      <div id="filtros" className="filters" hidden={!showFilters}>
        {([['mar', 'Mar'], ['dulce', 'Agua dulce']] as const).map(([h, label]) => (
          <button key={h} type="button" className="chip" aria-pressed={habitat === h} onClick={() => setFilter('medio', habitat === h ? null : h)}>
            {label}
          </button>
        ))}
        <select aria-label="Rareza" value={rarity} onChange={(e) => setFilter('rareza', e.target.value)}>
          <option value="">Todas las rarezas</option>
          {RARITIES.map((r) => <option key={r} value={r}>{RARITY_LABEL[r]}</option>)}
        </select>
      </div>
      <Segmented label="Estado" options={STATUS} value={status} onChange={(v) => setFilter('estado', v === 'todas' ? null : v)} />

      <h2 className="sr-only">Especies</h2>
      <p className="hint result-count" role="status">{`${visible.length} ${visible.length === 1 ? 'especie' : 'especies'}`}</p>
      {visible.length ? (
        <ul className="species-grid">
          {visible.map((s) => <li key={s.id}><SpeciesCard species={s} unlocked={unlocked.has(s.id)} photoUrl={photos.get(s.id)?.url} /></li>)}
        </ul>
      ) : (
        <div className="empty">
          <p>{status === 'capturadas' && !q && !active ? 'Todavía no has capturado ninguna especie. Registra tu primer pez con foto.' : 'Ningún pez coincide con lo que buscas.'}</p>
          <button type="button" className="btn secondary" onClick={() => setParams({}, { replace: true })}>Quitar filtros</button>
        </div>
      )}
    </div>
  );
}
