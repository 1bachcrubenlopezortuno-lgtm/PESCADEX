import { Link } from 'react-router-dom';
import { Icon } from '../ui/icons';
import { ARTICLE_BY_ID } from './articles';
import { PROTECTED_TIPS, SPECIES_TIPS } from './speciesTips';

const GuideLink = ({ id }: { id: string }) => <Link className="inline-link" to={`/guia/${id}`}>{ARTICLE_BY_ID[id].title}</Link>;

/** Apartado de la ficha. Las especies añadidas por el grupo no lo tienen. */
export function SpeciesGuide({ speciesId }: { speciesId: string }) {
  const safe = PROTECTED_TIPS[speciesId];
  if (safe)
    return (
      <>
        <h2>Si la pescas sin querer</h2>
        <dl className="facts">
          <div><dt>Reconócela</dt><dd>{safe.recognise}</dd></div>
          <div><dt>{safe.action ?? 'Suéltala'}</dt><dd>{safe.release}</dd></div>
        </dl>
      </>
    );
  const tip = SPECIES_TIPS[speciesId];
  if (!tip) return null;
  return (
    <>
      <h2>Cómo pescarlo</h2>
      {tip.care && (
        <Link className="care-link" to={`/guia/${tip.care}`}>
          <Icon name="aviso" size={20} />
          <span>Lee antes: {ARTICLE_BY_ID[tip.care].title}</span>
          <Icon name="siguiente" size={18} />
        </Link>
      )}
      <dl className="facts">
        <div><dt>Búscalo en</dt><dd>{tip.where}</dd></div>
        <div><dt>Cuándo</dt><dd>{tip.when}</dd></div>
        <div><dt>Cebo</dt><dd>{tip.bait}</dd></div>
        <div><dt>Montaje</dt><dd><GuideLink id={tip.rig} /></dd></div>
        <div><dt>Técnica</dt><dd><GuideLink id={tip.tech} /></dd></div>
        <div><dt>Consejo</dt><dd>{tip.tip}</dd></div>
      </dl>
    </>
  );
}
