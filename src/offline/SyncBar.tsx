import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../auth/AuthProvider';
import { SPECIES_BY_ID } from '../catalog/catalog';
import { Icon } from '../ui/icons';
import { onOutboxChange, pendingItems, removeItems, type Item } from './outbox';
import { flush, retryAll } from './sync';

function describe(i: Item): string {
  if (i.kind === 'catch') return SPECIES_BY_ID[i.catch.speciesId]?.commonName ?? 'Captura';
  if (i.kind === 'photo') return 'Foto de una captura';
  if (i.kind === 'outing') return i.outing.placeName ? `Jornada en ${i.outing.placeName}` : 'Jornada';
  return 'Fin de la jornada';
}

/** Aviso fijo cuando no hay conexión o queda algo por subir. También dispara las subidas. */
export function SyncBar() {
  const { profile } = useAuth();
  const user = profile!.id;
  const [items, setItems] = useState<Item[]>([]);
  const [online, setOnline] = useState(navigator.onLine);

  const refresh = useCallback(() => void pendingItems(user).then(setItems), [user]);
  useEffect(() => {
    refresh();
    const off = onOutboxChange(refresh);
    const kick = () => {
      setOnline(navigator.onLine);
      if (document.visibilityState === 'visible') void flush();
    };
    kick();
    window.addEventListener('online', kick);
    window.addEventListener('offline', kick);
    document.addEventListener('visibilitychange', kick);
    const every = setInterval(kick, 60_000);
    return () => {
      off();
      window.removeEventListener('online', kick);
      window.removeEventListener('offline', kick);
      document.removeEventListener('visibilitychange', kick);
      clearInterval(every);
    };
  }, [refresh]);

  const failed = items.filter((i) => i.error);
  const waiting = items.length - failed.length;
  const text = failed.length
    ? `${failed.length === 1 ? 'Hay 1 cosa que no se pudo subir' : `Hay ${failed.length} cosas que no se pudieron subir`}`
    : !online
      ? `Sin conexión.${waiting ? ` ${waiting === 1 ? '1 cosa guardada' : `${waiting} cosas guardadas`} en el móvil: se ${waiting === 1 ? 'subirá sola' : 'subirán solas'}.` : ' Puedes registrar igualmente.'}`
      : waiting
        ? `Subiendo ${waiting === 1 ? '1 cosa' : `${waiting} cosas`}…`
        : '';

  return (
    <div className={`syncbar${text ? '' : ' idle'}${failed.length ? ' failed' : ''}`}>
      <p role="status">{text}</p>
      {failed.length > 0 && (
        <details>
          <summary>Ver</summary>
          <ul>
            {failed.map((i) => (
              <li key={i.seq}>
                <span className="grow">{describe(i)}</span>
                <button type="button" className="link-btn" aria-label={`Descartar ${describe(i)}`} onClick={() => void removeItems([i.seq!])}>Descartar</button>
              </li>
            ))}
          </ul>
          <button type="button" className="btn secondary" onClick={() => void retryAll()}><Icon name="subir" size={20} />Reintentar</button>
        </details>
      )}
    </div>
  );
}
