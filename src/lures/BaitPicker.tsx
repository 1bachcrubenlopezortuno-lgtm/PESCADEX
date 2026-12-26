import { useEffect, useId, useRef, useState } from 'react';
import { normalizeName } from '../catalog/catalog';
import { listLures } from '../data/api';
import type { Lure } from '../data/types';
import { Icon } from '../ui/icons';
import { LureForm } from './LureForm';

/** Lo que ha picado: un señuelo del grupo (con foto) o un cebo escrito. */
export interface Bait {
  text: string;
  lureId: string | null;
}
export const NO_BAIT: Bait = { text: '', lureId: null };

const NATURAL = ['Gusana', 'Cangrejo', 'Gamba', 'Sardina', 'Choco', 'Calamar', 'Navaja', 'Mejillón', 'Lombriz', 'Maíz', 'Masilla', 'Boilie', 'Asticot', 'Pan'];

export function BaitPicker({ value, onChange }: { value: Bait; onChange(b: Bait): void }) {
  const id = useId();
  const [lures, setLures] = useState<Lure[]>([]);
  const [creating, setCreating] = useState(false);
  const change = useRef<HTMLButtonElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const moveFocus = useRef(false);

  useEffect(() => {
    listLures().then(setLures).catch(() => {});
  }, []);
  useEffect(() => {
    if (!moveFocus.current) return;
    moveFocus.current = false;
    (change.current ?? input.current)?.focus();
  });

  const choose = (b: Bait) => {
    moveFocus.current = true;
    onChange(b);
  };

  const lure = lures.find((l) => l.id === value.lureId);
  const n = normalizeName(value.text);
  const lureHits = lures.filter((l) => normalizeName(l.name).includes(n)).slice(0, 6);
  const baitHits = NATURAL.filter((b) => normalizeName(b).includes(n) && b !== value.text).slice(0, n ? 5 : 6);
  const pickedNatural = !value.lureId && NATURAL.includes(value.text);

  return (
    <div className="choice" role="group" aria-label="Con qué ha picado">
      {value.lureId || pickedNatural ? (
        <>
          <span className="choice-label">Cebo o señuelo</span>
          <div className="picked">
            {lure?.photoUrl && <img className="row-photo" src={lure.photoUrl} alt="" />}
            <strong className="grow">{value.text}</strong>
            <button ref={change} type="button" className="chip" aria-label="Cambiar cebo o señuelo" onClick={() => choose(NO_BAIT)}>Cambiar</button>
          </div>
        </>
      ) : creating ? (
        <LureForm
          initialName={value.text}
          onCancel={() => { moveFocus.current = true; setCreating(false); }}
          onCreated={(l) => {
            setLures((all) => [...all.filter((x) => x.id !== l.id), l]);
            setCreating(false);
            choose({ text: l.name, lureId: l.id });
          }}
        />
      ) : (
        <>
          <div className="field">
            <label htmlFor={id}>Cebo o señuelo</label>
            <input ref={input} id={id} value={value.text} maxLength={80} autoComplete="off" placeholder="Elige abajo o escríbelo" onChange={(e) => onChange({ text: e.target.value, lureId: null })} />
          </div>
          {lureHits.length > 0 && (
            <div className="lure-strip">
              {lureHits.map((l) => (
                <button key={l.id} type="button" className="lure-option" onClick={() => choose({ text: l.name, lureId: l.id })}>
                  {l.photoUrl ? <img src={l.photoUrl} alt="" loading="lazy" /> : <span className="row-photo none" />}
                  <span>{l.name}</span>
                </button>
              ))}
            </div>
          )}
          <div className="chips">
            {baitHits.map((b) => <button key={b} type="button" className="chip" onClick={() => choose({ text: b, lureId: null })}>{b}</button>)}
          </div>
          <button type="button" className="btn secondary" onClick={() => setCreating(true)}><Icon name="camara" size={20} />Subir un señuelo nuevo</button>
        </>
      )}
    </div>
  );
}
