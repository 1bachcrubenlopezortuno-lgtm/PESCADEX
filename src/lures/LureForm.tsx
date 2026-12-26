import { useRef, useState } from 'react';
import { createLure } from '../data/api';
import { preparePhoto } from '../data/photo';
import { photoErrorText } from '../data/photoError';
import { LURE_KIND_LABEL, type Lure, type LureKind } from '../data/types';
import { ErrorText } from '../ui/basics';
import { ChipChoice } from '../ui/ChipChoice';
import { PhotoInput } from '../ui/PhotoInput';

/** Alta de un señuelo con su foto. Sin <form>: puede ir dentro del registro de una captura. */
export function LureForm({ initialName = '', onCreated, onCancel }: { initialName?: string; onCreated(l: Lure): void; onCancel(): void }) {
  const id = useRef(crypto.randomUUID());
  const [files, setFiles] = useState<File[]>([]);
  const [name, setName] = useState(initialName);
  const [kind, setKind] = useState<LureKind>('vinilo');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function save() {
    if (!files[0]) return setError('Falta la foto del señuelo.');
    if (!name.trim()) return setError('Ponle un nombre, por ejemplo «Vinilo rosa 10 cm».');
    setBusy(true);
    setError(null);
    try {
      onCreated(await createLure({ id: id.current, name, kind, photo: await preparePhoto(files[0]) }));
    } catch (err) {
      setError(`No se pudo guardar el señuelo. ${photoErrorText(err)}`);
      setBusy(false);
    }
  }

  return (
    <div className="nested" role="group" aria-label="Señuelo nuevo">
      <h2>Señuelo nuevo</h2>
      <PhotoInput label="Foto del señuelo" files={files} onChange={setFiles} hint="" />
      <label className="field">
        Nombre del señuelo
        <input value={name} maxLength={50} autoComplete="off" placeholder="Vinilo rosa 10 cm" onChange={(e) => setName(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); void save(); } }} />
      </label>
      <ChipChoice label="Tipo" options={LURE_KIND_LABEL} value={kind} onChange={(k) => k && setKind(k)} />
      {error && <ErrorText>{error}</ErrorText>}
      <div className="row">
        <button type="button" className="btn" disabled={busy} onClick={() => void save()}>{busy ? 'Guardando…' : 'Guardar señuelo'}</button>
        <button type="button" className="btn secondary" disabled={busy} onClick={onCancel}>Cancelar</button>
      </div>
    </div>
  );
}
