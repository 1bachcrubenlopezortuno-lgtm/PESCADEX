import { Link } from 'react-router-dom';
import { REVIEWED, RULES, RULE_SOURCES } from '../catalog/rules';
import type { Species } from '../catalog/types';

const DECLARE = { ambas: 'en toda la costa', golfo: 'en el Golfo de Cádiz', mediterraneo: 'en el Mediterráneo' };
const NO_SIZE = 'Sin talla en la tabla oficial';

/** Normativa de la especie. Las añadidas por el grupo no tienen datos: se avisa. */
export function SpeciesRules({ species }: { species: Species }) {
  const rule = RULES[species.id];
  const locked = species.legal === 'protegida';
  const sources = species.habitats.flatMap((h) => RULE_SOURCES[h]);
  const sea = species.habitats.includes('mar');
  return (
    <>
      <h2>Normativa</h2>
      {!rule && !locked && <p>No tenemos la normativa de esta especie. Compruébala en las fuentes oficiales antes de quedártela.</p>}
      {rule && (
        <dl className="facts">
          {sea && <div><dt>Talla, Golfo de Cádiz</dt><dd>{rule.golfo ?? NO_SIZE}</dd></div>}
          {sea && <div><dt>Talla, Mediterráneo</dt><dd>{rule.med ?? NO_SIZE}</dd></div>}
          {rule.rio && <div><dt>Talla, agua dulce</dt><dd>{rule.rio}</dd></div>}
          {rule.season && <div><dt>Cuándo se puede</dt><dd>{rule.season}</dd></div>}
          {rule.special && <div><dt>PescaREC</dt><dd>Declárala en 24 horas, también si la sueltas. Desde barco necesitas además autorización específica.</dd></div>}
          {rule.declare && <div><dt>Junta</dt><dd>Hay que declarar la captura {DECLARE[rule.declare]} el mismo día.</dd></div>}
          {rule.notes && <div><dt>Ojo</dt><dd>{rule.notes.length > 1 ? <ul className="rule-notes">{rule.notes.map((n) => <li key={n}>{n}</li>)}</ul> : rule.notes[0]}</dd></div>}
        </dl>
      )}
      <p className="hint">
        Revisado el {REVIEWED}. Es un resumen: lo que vale es la norma oficial. <Link className="inline-link" to="/guia/licencias">Cupos y normas generales</Link>
      </p>
      <ul className="rule-sources">
        {sources.map((l) => <li key={l.url}><a href={l.url} target="_blank" rel="noreferrer">{l.label}</a></li>)}
      </ul>
    </>
  );
}
