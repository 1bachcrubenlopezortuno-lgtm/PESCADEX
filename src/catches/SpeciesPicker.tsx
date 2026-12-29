import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { findByName, normalizeName } from '../catalog/catalog';
import { FATE_HELP, catchFate } from '../catalog/rules';
import { useCatalog } from '../catalog/CatalogProvider';
import { RARITIES, RARITY_LABEL, type Habitat, type Rarity, type Species } from '../catalog/types';
import { createCustomSpecies } from '../data/api';
import { ErrorText } from '../ui/basics';
import { Icon } from '../ui/icons';

const capitalize = (s: string) => s.trim().charAt(0).toUpperCase() + s.trim().slice(1);

function CreateSpeciesForm({ initialName, onCreated, onCancel }: { initialName: string; onCreated(s: Species): void; onCancel(): void }) {
  const { addCustom } = useCatalog();
  const ids = useId();
  const [name, setName] = useState(capitalize(initialName));
  const [scientific, setScientific] = useState('');
  const [medio, setMedio] = useState<'mar' | 'dulce' | 'ambos'>('mar');
  const [rarity, setRarity] = useState<Rarity>('poco_comun');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    const clean = capitalize(name);
    if (!clean) return setError('Escribe el nombre del pez.');
    const existing = findByName(clean);
    if (existing) return setError(`«${existing.commonName}» ya está en la Pescadex.`);
    setBusy(true);
    setError(null);
    try {
      const habitats: Habitat[] = medio === 'ambos' ? ['mar', 'dulce'] : [medio];
      const s = await createCustomSpecies({ commonName: clean, scientificName: scientific, habitats, rarity });
      addCustom(s);
      onCreated(s);
    } catch {
      setError('No se pudo crear la especie. Revisa la conexión.');
      setBusy(false);
    }
  }

  // Sin <form> propio: este bloque puede ir dentro de otro formulario.
  return (
    <div className="create-species" role="group" aria-label="Nueva especie">
      <strong>Nueva especie para la Pescadex</strong>
      <label className="field" htmlFor={`${ids}-n`}>
        Nombre
        <input id={`${ids}-n`} autoFocus value={name} maxLength={40} onChange={(e) => setName(e.target.value)} />
      </label>
      <label className="field" htmlFor={`${ids}-s`}>
        Nombre científico (opcional)
        <input id={`${ids}-s`} value={scientific} maxLength={80} onChange={(e) => setScientific(e.target.value)} placeholder="Parablennius gattorugine" />
      </label>
      <div className="row two">
        <label className="field" htmlFor={`${ids}-m`}>
          Medio
          <select id={`${ids}-m`} value={medio} onChange={(e) => setMedio(e.target.value as typeof medio)}>
            <option value="mar">Mar</option>
            <option value="dulce">Agua dulce</option>
            <option value="ambos">Ambos</option>
          </select>
        </label>
        <label className="field" htmlFor={`${ids}-r`}>
          Rareza
          <select id={`${ids}-r`} value={rarity} onChange={(e) => setRarity(e.target.value as Rarity)}>
            {RARITIES.map((r) => <option key={r} value={r}>{RARITY_LABEL[r]}</option>)}
          </select>
        </label>
      </div>
      {error && <ErrorText>{error}</ErrorText>}
      <div className="row">
        <button type="button" className="btn" disabled={busy} onClick={() => void submit()}>Crear especie</button>
        <button type="button" className="btn secondary" onClick={onCancel}>Cancelar</button>
      </div>
    </div>
  );
}

export function SpeciesPicker({ value, onChange }: { value: Species | null; onChange(s: Species | null): void }) {
  const { species, version } = useCatalog();
  const [q, setQ] = useState('');
  const [creating, setCreating] = useState(false);
  const inputId = useId();
  const input = useRef<HTMLInputElement>(null);
  const change = useRef<HTMLButtonElement>(null);
  const touched = useRef(false);

  // Al elegir o cambiar, el campo desaparece: el foco pasa a lo que lo sustituye.
  useEffect(() => {
    if (!touched.current) return;
    touched.current = false;
    (value ? change.current : input.current)?.focus();
  }, [value, creating]);

  const pick = (s: Species | null) => {
    touched.current = true;
    onChange(s);
  };

  const results = useMemo(() => {
    const n = normalizeName(q);
    if (!n) return [];
    return species.filter((s) => normalizeName(s.commonName).includes(n) || normalizeName(s.scientificName).includes(n)).slice(0, 8);
  }, [q, species, version]); // eslint-disable-line react-hooks/exhaustive-deps

  if (value) {
    const fate = catchFate(value);
    return (
      <div className="field">
        <span>Especie</span>
        <div className="picked">
          <div className="grow">
            <strong>{value.commonName}</strong>
            {value.scientificName && <em lang="la">{value.scientificName}</em>}
          </div>
          <button ref={change} type="button" className="chip" aria-label="Cambiar especie" onClick={() => pick(null)}>Cambiar</button>
          {value.legal !== 'libre' && <p className="legal-inline"><Icon name="aviso" size={18} /><span>{value.legalNote}</span></p>}
          {fate && <p className="legal-inline"><Icon name="aviso" size={18} /><strong>{FATE_HELP[fate]}</strong></p>}
        </div>
      </div>
    );
  }
  if (creating) {
    return (
      <CreateSpeciesForm
        initialName={q}
        onCancel={() => {
          touched.current = true;
          setCreating(false);
        }}
        onCreated={(s) => {
          setCreating(false);
          setQ('');
          pick(s);
        }}
      />
    );
  }
  const searching = q.trim() !== '';
  return (
    <div className="field">
      <label htmlFor={inputId}>Buscar especie</label>
      <input
        ref={input}
        id={inputId}
        value={q}
        placeholder="Dorada, lubina, barbo…"
        autoComplete="off"
        enterKeyHint="search"
        aria-describedby={`${inputId}-n`}
        onChange={(e) => setQ(e.target.value)}
        onKeyDown={(e) => {
          if (e.key !== 'Enter') return;
          e.preventDefault(); // que Intro no envíe el formulario a medias
          if (results.length === 1) pick(results[0]);
        }}
      />
      <span id={`${inputId}-n`} role="status" className={searching && results.length === 0 ? 'hint' : 'sr-only'}>
        {!searching ? '' : results.length === 0 ? 'No está en la Pescadex. Puedes añadirla tú.' : results.length === 1 ? '1 resultado' : `${results.length} resultados`}
      </span>
      {results.length > 0 && (
        <ul className="rows picker-results">
          {results.map((s) => (
            <li key={s.id}>
              <button type="button" className="row-link" onClick={() => pick(s)}>
                <span>
                  <strong>{s.commonName}</strong>
                  {s.scientificName && <small lang="la">{s.scientificName}</small>}
                </span>
                {s.legal !== 'libre' && <span className="tag warn">{s.legal === 'protegida' ? 'Prohibida' : 'Regulada'}</span>}
              </button>
            </li>
          ))}
        </ul>
      )}
      {searching && results.length === 0 && (
        <button type="button" className="btn secondary" onClick={() => setCreating(true)}>{`Crear «${q.trim()}»`}</button>
      )}
    </div>
  );
}
