import { useEffect, useRef, useState } from 'react';
import { Icon } from './icons';

/** Miniatura de una captura. Con varias fotos se reparten el hueco, para que se vea que hay más de una. */
export function PhotoTile({ urls }: { urls: string[] }) {
  const shown = urls.length > 4 ? urls.slice(0, 4) : urls;
  return (
    <span className={`photo-tile n${shown.length}`} data-testid="photo-tile">
      {shown.map((u) => <img key={u} src={u} alt="" loading="lazy" />)}
      {urls.length > 1 && <span className="photo-count">{urls.length} fotos</span>}
    </span>
  );
}

/** Fotos completas, sin recortar. Al tocar una se abre a pantalla completa. */
export function PhotoGallery({ urls, alt }: { urls: string[]; alt: string }) {
  const [open, setOpen] = useState<number | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const many = urls.length > 1;
  const altOf = (i: number) => (many ? `${alt}, foto ${i + 1} de ${urls.length}` : alt);
  const isOpen = open !== null;

  useEffect(() => {
    if (isOpen) dialog.current?.showModal?.();
  }, [isOpen]);

  // close() devuelve el foco a la foto desde la que se abrió.
  const close = () => (dialog.current?.open ? dialog.current.close() : setOpen(null));
  const move = (d: number) => setOpen((i) => (i === null ? i : (i + d + urls.length) % urls.length));

  return (
    <>
      <div className={`photos${many ? ' many' : ''}`}>
        {urls.map((u, i) => (
          <button key={u} type="button" onClick={() => setOpen(i)}>
            <img src={u} alt={altOf(i)} />
            <span className="sr-only">Ver entera</span>
          </button>
        ))}
      </div>
      {open !== null && urls[open] && (
        <dialog
          ref={dialog}
          className="photo-viewer"
          aria-label="Foto entera"
          onClose={() => setOpen(null)}
          onKeyDown={(e) => {
            if (many && e.key === 'ArrowRight') move(1);
            if (many && e.key === 'ArrowLeft') move(-1);
          }}
        >
          <img src={urls[open]} alt={altOf(open)} onClick={close} />
          <div className="photo-viewer-bar">
            {many && <button type="button" aria-label="Foto anterior" onClick={() => move(-1)}><Icon name="volver" /></button>}
            {many && <span role="status">{open + 1} de {urls.length}</span>}
            {many && <button type="button" aria-label="Foto siguiente" onClick={() => move(1)}><Icon name="siguiente" /></button>}
            <button type="button" aria-label="Cerrar foto" onClick={close}><Icon name="cerrar" /></button>
          </div>
        </dialog>
      )}
    </>
  );
}
