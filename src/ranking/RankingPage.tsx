import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../auth/AuthProvider';
import { SPECIES_BY_ID } from '../catalog/catalog';
import { listCatches, listOutings, listProfiles } from '../data/api';
import type { Catch, Outing, Profile } from '../data/types';
import { Avatar } from '../ui/Avatar';
import { BackLink, ErrorText, Loading, Segmented, usePageTitle } from '../ui/basics';
import { formatLength, formatWeight } from '../ui/format';
import { speciesRecords, standings, type Standing } from './standings';

type Board = 'nivel' | 'capturas' | 'especies' | 'records';

const BOARDS: { id: Board; label: string }[] = [
  { id: 'capturas', label: 'Capturas' },
  { id: 'especies', label: 'Especies' },
  { id: 'nivel', label: 'Nivel' },
  { id: 'records', label: 'Récords' },
];

const VALUE: Record<Exclude<Board, 'records'>, (s: Standing) => number> = {
  nivel: (s) => s.xp,
  capturas: (s) => s.validCatches,
  especies: (s) => s.species,
};

const HOW: Record<Board, string> = {
  nivel: 'Sube con los XP. Cada captura con foto da más cuanto más rara es la especie, el triple si es la primera vez que la sacas y la mitad más si es tu récord. Cada jornada da 5 XP, también si te etiquetan.',
  capturas: 'Cuenta las capturas con foto. El peso y la medida no influyen.',
  especies: 'Cuenta las especies distintas que has sacado, con foto.',
  records: 'La pieza más grande de cada especie. Solo entran las que tienen peso o medida.',
};

function valueLabel(board: Exclude<Board, 'records'>, s: Standing): string {
  if (board === 'nivel') return `Nivel ${s.level.level}, ${s.xp} XP`;
  if (board === 'capturas') return `${s.validCatches} ${s.validCatches === 1 ? 'captura' : 'capturas'}`;
  return `${s.species} ${s.species === 1 ? 'especie' : 'especies'}`;
}

export function RankingPage() {
  const { profile } = useAuth();
  usePageTitle('Ranking');
  const [board, setBoard] = useState<Board>('capturas');
  const [data, setData] = useState<{ profiles: Profile[]; catches: Catch[]; outings: Outing[] } | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([listProfiles(), listCatches({}), listOutings({})])
      .then(([profiles, catches, outings]) => setData({ profiles, catches, outings }))
      .catch(() => setError('No se pudo cargar el ranking.'));
  }, []);

  const table = useMemo(() => (data ? standings(data.profiles, data.catches, data.outings) : []), [data]);
  const records = useMemo(() => (data ? speciesRecords(data.catches) : []), [data]);
  const name = (id: string) => data?.profiles.find((p) => p.id === id)?.displayName ?? '¿?';

  return (
    <div>
      <BackLink to="/grupo" />
      <h1>Ranking</h1>
      <Segmented<Board> label="Clasificar por" options={BOARDS} value={board} onChange={setBoard} />
      <p className="muted">{HOW[board]}</p>
      {error && <ErrorText>{error}</ErrorText>}
      {!data && !error && <Loading what="Cargando el ranking…" />}

      {data && board !== 'records' && (
        <ol className="ranking">
          {[...table]
            .sort((a, b) => VALUE[board](b) - VALUE[board](a) || a.profile.displayName.localeCompare(b.profile.displayName))
            .map((s, i) => (
              <li key={s.profile.id} data-testid="rank-row">
                <Link to={`/perfil/${s.profile.id}`} className={`rank-row${s.profile.id === profile!.id ? ' me' : ''}`}>
                  <span className={`rank-pos p${i + 1}`}><span className="sr-only">Puesto </span>{i + 1}</span>
                  <Avatar profile={s.profile} size={40} decorative />
                  <span className="rank-name">{s.profile.displayName}{s.profile.id === profile!.id && <span className="you"> (tú)</span>}</span>
                  <span className="rank-value">{valueLabel(board, s)}</span>
                </Link>
              </li>
            ))}
        </ol>
      )}

      {data && board === 'records' && (
        records.length ? (
          <ul className="rows">
            {records.map((r) => (
              <li key={r.speciesId} data-testid={`record-${r.speciesId}`}>
                <Link className="row-link" to={`/captura/${r.catchId}`}>
                  <span><strong>{SPECIES_BY_ID[r.speciesId]?.commonName ?? r.speciesId}</strong></span>
                  <span className="value">
                    {[r.weightG && formatWeight(r.weightG), r.lengthCm && formatLength(r.lengthCm)].filter(Boolean).join(', ')}
                    <small>{name(r.userId)}</small>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="muted">Aún no hay récords. Apunta el peso o la medida de tus capturas.</p>
        )
      )}
    </div>
  );
}
