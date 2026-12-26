import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../auth/AuthProvider';
import { SPECIES_BY_ID } from '../catalog/catalog';
import { deleteLure, listCatches, listLures, listProfiles } from '../data/api';
import { LURE_KIND_LABEL, type Catch, type Lure, type Profile } from '../data/types';
import { BackLink, ErrorText, Loading, usePageTitle } from '../ui/basics';
import { DangerAction } from '../ui/DangerAction';
import { formatWeight } from '../ui/format';
import { hallOfFame } from './hall';
import { LureForm } from './LureForm';

export function HallPage() {
  const { profile } = useAuth();
  usePageTitle('Salón de la fama');
  const [data, setData] = useState<{ lures: Lure[]; catches: Catch[]; profiles: Profile[] } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);

  const load = useCallback(() => {
    Promise.all([listLures(), listCatches({}), listProfiles()])
      .then(([lures, catches, profiles]) => setData({ lures, catches, profiles }))
      .catch(() => setError('No se pudo cargar el salón de la fama. Revisa la conexión.'));
  }, []);
  useEffect(load, [load]);

  const hall = useMemo(() => (data ? hallOfFame(data.lures, data.catches) : []), [data]);
  const name = (id: string) => data?.profiles.find((p) => p.id === id)?.displayName ?? 'alguien del grupo';

  return (
    <div>
      <BackLink to="/ranking" />
      <h1>Salón de la fama</h1>
      <p className="muted">Los señuelos que más pescan. Cuentan las capturas con foto, las haga quien las haga.</p>
      {adding ? (
        <div>
          <LureForm onCancel={() => setAdding(false)} onCreated={() => { setAdding(false); load(); }} />
        </div>
      ) : (
        <button className="btn block" onClick={() => setAdding(true)}>Subir un señuelo</button>
      )}
      {error && <ErrorText>{error}</ErrorText>}
      {!data && !error && <Loading what="Cargando los señuelos…" />}
      {data && hall.length === 0 && <p className="empty">Todavía no hay señuelos. Sube la foto del vinilo que mejor te funciona y elígelo al registrar tus capturas.</p>}
      <ol className="hall">
        {hall.map(({ lure, catches, best }, i) => {
          const n = catches.length;
          return (
            <li key={lure.id} data-testid="lure" className={`lure${i === 0 && n ? ' first' : ''}`}>
              <div className="lure-photo">
                {lure.photoUrl && <img src={lure.photoUrl} alt={`Señuelo ${lure.name}`} loading="lazy" />}
                {n > 0 && <span className={`rank-pos p${i + 1}`}><span className="sr-only">Puesto </span>{i + 1}</span>}
              </div>
              <div className="lure-text">
                <h2>{lure.name}</h2>
                <p className="muted">{LURE_KIND_LABEL[lure.kind]}. {lure.createdBy === profile!.id ? 'Lo subiste tú' : `Lo subió ${name(lure.createdBy)}`}</p>
                <p><strong>{n === 0 ? 'Por estrenar' : `${n} ${n === 1 ? 'captura' : 'capturas'}`}</strong></p>
                {best && (
                  <p>
                    Mejor pieza:{' '}
                    <Link className="inline-link" to={`/captura/${best.id}`}>
                      {SPECIES_BY_ID[best.speciesId]?.commonName ?? 'pez'}{best.weightG ? `, ${formatWeight(best.weightG)}` : ''}
                    </Link>
                  </p>
                )}
                {lure.createdBy === profile!.id && (
                  <DangerAction
                    quiet
                    label={`Eliminar ${lure.name}`}
                    message="Se quitará del salón de la fama. Las capturas hechas con él se conservan."
                    onConfirm={async () => {
                      await deleteLure(lure);
                      load();
                    }}
                  />
                )}
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
