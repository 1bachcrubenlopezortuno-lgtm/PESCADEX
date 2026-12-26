import { useCallback, useEffect, useState } from 'react';
import { deleteLure, deleteRod, listLures, listRods } from '../data/api';
import { LURE_KIND_LABEL, type Lure, type Rod } from '../data/types';
import { ErrorText } from '../ui/basics';
import { DangerAction } from '../ui/DangerAction';
import { RodForm } from './RodForm';

/** Tus cañas (y los señuelos que has subido), en tu perfil. */
export function MyGear({ me }: { me: string }) {
  const [rods, setRods] = useState<Rod[] | null>(null);
  const [lures, setLures] = useState<Lure[]>([]);
  const [error, setError] = useState(false);
  const [form, setForm] = useState<'none' | 'new' | string>('none');

  const load = useCallback(() => {
    listRods().then((r) => { setRods(r); setError(false); }).catch(() => setError(true));
    listLures().then((l) => setLures(l.filter((x) => x.createdBy === me))).catch(() => {});
  }, [me]);
  useEffect(load, [load]);
  const done = () => { setForm('none'); load(); };

  return (
    <>
      <h2>Mis cañas</h2>
      <p className="muted">Guárdalas con todo su montaje y añádelas a tus jornadas con un toque. Esta lista solo la ves tú.</p>
      {error && <ErrorText>No se pudieron cargar tus cañas. Revisa la conexión.</ErrorText>}
      {rods && rods.length > 0 && (
        <ul className="rows gear-list">
          {rods.map((r) => (
            <li key={r.id} data-testid="rod">
              {form === r.id ? <RodForm initial={r} onCancel={() => setForm('none')} onSaved={done} /> : (
                <>
                  <h3>{r.name}</h3>
                  <dl className="rod-facts">
                    {([['Caña', r.rod], ['Carrete', r.reel], ['Acción', r.action], ['Línea', r.line], ['Bajo de línea', r.leader], ['Accesorios', r.extras]] as const)
                      .filter(([, v]) => v)
                      .map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
                  </dl>
                  <div className="row">
                    <button type="button" className="link-btn plain" aria-label={`Cambiar ${r.name}`} onClick={() => setForm(r.id)}>Cambiar</button>
                    <DangerAction quiet label={`Eliminar ${r.name}`} message="Se quitará de tu lista. Las jornadas donde la usaste no cambian." onConfirm={async () => { await deleteRod(r.id); load(); }} />
                  </div>
                </>
              )}
            </li>
          ))}
        </ul>
      )}
      {form === 'new' ? <RodForm onCancel={() => setForm('none')} onSaved={done} /> : <button className="btn secondary block" onClick={() => setForm('new')}>Añadir una caña</button>}

      {lures.length > 0 && (
        <>
          <h2>Mis señuelos</h2>
          <ul className="rows gear-list">
            {lures.map((l) => (
              <li key={l.id} className="lure-row">
                {l.photoUrl && <img className="row-photo" src={l.photoUrl} alt="" loading="lazy" />}
                <span className="grow"><strong>{l.name}</strong><small>{LURE_KIND_LABEL[l.kind]}</small></span>
                <DangerAction quiet label={`Eliminar ${l.name}`} message="Se quitará de la lista de señuelos del grupo. Las capturas hechas con él se conservan." onConfirm={async () => { await deleteLure(l); load(); }} />
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}
