import { Link } from 'react-router-dom';
import { speciesNumber } from '../catalog/catalog';
import { RARITY_LABEL, type Species } from '../catalog/types';
import { Icon } from '../ui/icons';
import { SpeciesArt } from './SpeciesArt';

export function SpeciesCard({ species, unlocked, photoUrl }: { species: Species; unlocked: boolean; photoUrl?: string }) {
  const locked = species.legal === 'protegida';
  return (
    <Link
      to={`/especie/${species.id}`}
      className={`species-card${unlocked ? ' unlocked' : ''}${locked && !unlocked ? ' locked' : ''}`}
      data-testid={`species-${species.id}`}
      style={{ ['--rc' as string]: `var(--r-${species.rarity})` }}
    >
      <span className="species-media">
        <SpeciesArt species={species} revealed={unlocked} photoUrl={photoUrl} />
        {species.legal === 'regulada' && <span className="species-badge"><Icon name="aviso" size={16} /></span>}
      </span>
      <span className="species-num" aria-hidden="true">{speciesNumber(species.id)}</span>
      <span className="species-name">{species.commonName}</span>
      <span className="species-rarity">{locked && !unlocked ? 'Prohibida' : RARITY_LABEL[species.rarity]}</span>
      <span className="sr-only">{unlocked ? 'capturada' : locked ? 'no se puede pescar' : 'pendiente'}{species.legal === 'regulada' && ', regulada'}</span>
    </Link>
  );
}
