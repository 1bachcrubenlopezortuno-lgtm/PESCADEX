import { FATE_LABEL, catchFate } from '../catalog/rules';
import type { Species } from '../catalog/types';

/** «Liberado» o «Retirado del agua» en las capturas que no se pueden quedar. */
export function FateTag({ species }: { species: Species | undefined }) {
  const fate = catchFate(species);
  return fate && <span className="tag">{FATE_LABEL[fate]}</span>;
}
