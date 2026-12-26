import { useEffect, useId, useState } from 'react';
import { UNREADABLE } from '../data/photoError';
import { ErrorText } from './basics';
import { Icon } from './icons';

/** Selector de fotos con botón grande, miniaturas y opción de quitar cada una. */
export function PhotoInput({ label, files, onChange, multiple = false, hint }: { label: string; files: File[]; onChange(f: File[]): void; multiple?: boolean; hint?: string }) {
  const id = useId();
  const [urls, setUrls] = useState<string[]>([]);
  const [broken, setBroken] = useState<string[]>([]); // miniaturas que el navegador no sabe abrir
  useEffect(() => {
    const u = files.map((f) => URL.createObjectURL(f));
    setUrls(u);
    return () => u.forEach((x) => URL.revokeObjectURL(x));
  }, [files]);

  return (
    <div className="photo-input">
      <input
        id={id}
        className="sr-only"
        type="file"
        accept="image/*"
        multiple={multiple}
        aria-label={label}
        aria-describedby={hint === '' ? undefined : `${id}-h`}
        onChange={(e) => {
          const picked = Array.from(e.target.files ?? []);
          e.target.value = '';
          if (picked.length) onChange(multiple ? [...files, ...picked] : picked.slice(0, 1));
        }}
      />
      {urls.length > 0 && (
        <ul className="thumbs">
          {urls.map((u, i) => (
            <li key={u + i}>
              <img src={u} alt={`Foto ${i + 1}`} onError={() => setBroken((b) => [...b, u])} />
              <button type="button" aria-label={`Quitar foto ${i + 1}`} onClick={() => onChange(files.filter((_, j) => j !== i))}>
                <Icon name="cerrar" size={18} />
              </button>
            </li>
          ))}
        </ul>
      )}
      {urls.some((u) => broken.includes(u)) && <ErrorText>{UNREADABLE}</ErrorText>}
      <label htmlFor={id} className={`photo-drop${files.length ? ' small' : ''}`}>
        <Icon name="camara" size={28} />
        <span>{files.length === 0 ? (label.startsWith('Foto del') ? label : 'Añadir foto') : multiple ? 'Añadir otra foto' : 'Cambiar foto'}</span>
      </label>
      {hint !== '' && <p className="hint" id={`${id}-h`}>{hint ?? (files.length ? 'Con foto, la captura da XP y desbloquea la especie.' : 'Sin foto se guarda, pero no da XP ni desbloquea la especie.')}</p>}
    </div>
  );
}
