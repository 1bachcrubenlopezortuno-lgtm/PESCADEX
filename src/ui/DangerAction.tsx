import { useEffect, useId, useRef, useState } from 'react';
import { ErrorText } from './basics';

/**
 * Botón de borrado con confirmación en la propia página. El foco entra en "Cancelar",
 * Escape cancela y al cerrar vuelve al botón. Con `blocked` explica por qué no se puede.
 */
export function DangerAction({ label, message, blocked, quiet = false, onConfirm }: { label: string; quiet?: boolean; message: string; blocked?: string; onConfirm(): Promise<void> }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const cancel = useRef<HTMLButtonElement>(null);
  const wasOpen = useRef(false);
  const id = useId();

  useEffect(() => {
    if (open) cancel.current?.focus();
    else if (wasOpen.current) trigger.current?.focus();
    wasOpen.current = open;
  }, [open]);

  async function confirm() {
    setBusy(true);
    setError(null);
    try {
      await onConfirm();
    } catch {
      setError('No se pudo eliminar. Revisa la conexión e inténtalo de nuevo.');
      setBusy(false);
    }
  }

  if (!open) return <button ref={trigger} type="button" className={quiet ? 'link-btn' : 'btn ghost-danger block'} aria-label={label} onClick={() => setOpen(true)}>{quiet ? 'Eliminar' : label}</button>;
  return (
    <div className="card confirm" role="alertdialog" aria-label={label} aria-describedby={id} onKeyDown={(e) => e.key === 'Escape' && !busy && setOpen(false)}>
      <p id={id}>{blocked ?? message}</p>
      {error && <ErrorText>{error}</ErrorText>}
      <div className="row">
        {!blocked && <button type="button" className="btn danger" disabled={busy} onClick={() => void confirm()}>{busy ? 'Eliminando…' : 'Sí, eliminar'}</button>}
        <button ref={cancel} type="button" className="btn secondary" disabled={busy} onClick={() => setOpen(false)}>{blocked ? 'Entendido' : 'Cancelar'}</button>
      </div>
    </div>
  );
}
