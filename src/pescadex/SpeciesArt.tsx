import type { Species } from '../catalog/types';
import { Icon } from '../ui/icons';
import { FishSilhouette } from './FishSilhouette';

// Ilustraciones en src/catalog/art/<id>.<ext>; las que falten usan el pez genérico.
const files = import.meta.glob('../catalog/art/*.{png,jpg,jpeg,webp,svg}', { eager: true, import: 'default', query: '?url' }) as Record<string, string>;
const ART: Record<string, string> = Object.fromEntries(
  Object.entries(files).map(([path, url]) => [path.split('/').pop()!.replace(/\.[^.]+$/, ''), url]),
);

export function speciesImage(id: string): string | undefined {
  return ART[id];
}

/** Imagen de la especie: interrogación sin capturar; tu foto, la ilustración o un pez genérico si ya la tienes. Llena su contenedor. */
export function SpeciesArt({ species, revealed, photoUrl }: { species: Species; revealed: boolean; photoUrl?: string }) {
  if (!revealed) {
    return (
      <span className="art art-unknown" data-testid="art-unknown" aria-hidden="true">
        {species.legal === 'protegida' ? <Icon name="candado" size={32} /> : '?'}
      </span>
    );
  }
  const img = photoUrl ?? ART[species.id];
  return (
    <span className={`art ${photoUrl ? 'art-photo' : 'art-drawing'}`} data-testid="art-revealed" aria-hidden="true">
      {img ? <img src={img} alt="" loading="lazy" /> : <FishSilhouette species={species} revealed size={72} />}
    </span>
  );
}
