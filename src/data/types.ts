import type { Conditions, Tide } from '../outings/conditions';

export interface Profile {
  id: string;
  displayName: string;
  avatarPath: string | null;
  /** URL firmada de la foto de perfil (si tiene). */
  avatarUrl?: string | null;
}

export type OutingMode = 'surfcasting' | 'spinning' | 'barco' | 'embalse' | 'rio' | 'otra';

export const OUTING_MODE_LABEL: Record<OutingMode, string> = {
  surfcasting: 'Surfcasting',
  spinning: 'Spinning',
  barco: 'Barco',
  embalse: 'Embalse',
  rio: 'Río',
  otra: 'Otra',
};

export interface LatLng {
  lat: number;
  lng: number;
}

export interface Outing {
  id: string;
  ownerId: string;
  startedAt: string;
  endedAt: string | null;
  mode: OutingMode;
  note: string | null;
  placeName: string | null;
  conditions: Conditions;
  companionIds: string[];
  approx: LatLng | null;
  exact: LatLng | null;
  shareExact: boolean;
  /** Cañas y montaje, una por línea. */
  gear: string | null;
  createdAt: string;
  pending?: boolean;
}

export interface Catch {
  id: string;
  outingId: string;
  userId: string;
  speciesId: string;
  caughtAt: string;
  weightG: number | null;
  lengthCm: number | null;
  bait: string | null;
  note: string | null;
  shareExact: boolean;
  approx: LatLng | null;
  exact: LatLng | null;
  photoUrls: string[];
  /** Rutas en el almacenamiento, en el mismo orden que photoUrls. */
  photoPaths: string[];
  gear: string | null;
  lureId: string | null;
  /** Marea a la hora de la captura. */
  tide?: Tide | null;
  createdAt: string;
  /** Guardada en el móvil, aún sin subir. */
  pending?: boolean;
}

export interface NewCatch {
  id: string;
  outingId: string;
  speciesId: string;
  caughtAt: string;
  weightG?: number;
  lengthCm?: number;
  bait?: string;
  gear?: string;
  lureId?: string | null;
  note?: string;
  shareExact: boolean;
  location: LatLng | null;
  /** Dónde mirar la marea al subirla (no se guarda). Vacío en agua dulce o sin ubicación. */
  tideAt?: LatLng | null;
  tide?: Tide | null;
}

export interface NewOuting {
  id: string;
  startedAt: string;
  endedAt?: string;
  mode: OutingMode;
  companionIds: string[];
  location: LatLng | null;
  shareExact: boolean;
  note?: string;
  placeName?: string;
  conditions?: Conditions;
  gear?: string;
}

/** Caña personal con su montaje. Los campos sin rellenar van vacíos. */
export interface Rod {
  id: string;
  name: string;
  rod: string;
  reel: string;
  action: string;
  line: string;
  leader: string;
  extras: string;
}

export type LureKind = 'vinilo' | 'minnow' | 'paseante' | 'popper' | 'jig' | 'cucharilla' | 'pluma' | 'otro';

export const LURE_KIND_LABEL: Record<LureKind, string> = {
  vinilo: 'Vinilo',
  minnow: 'Minnow',
  paseante: 'Paseante',
  popper: 'Popper',
  jig: 'Jig',
  cucharilla: 'Cucharilla',
  pluma: 'Pluma',
  otro: 'Otro',
};

export interface Lure {
  id: string;
  createdBy: string;
  name: string;
  kind: LureKind;
  photoPath: string;
  photoUrl: string;
}

export type ReactionKind = 'aplauso' | 'fuego' | 'risa' | 'envidia';
export const REACTIONS: Record<ReactionKind, { emoji: string; label: string }> = {
  aplauso: { emoji: '👏', label: 'Bravo' },
  fuego: { emoji: '🔥', label: 'Vaya bicho' },
  risa: { emoji: '😂', label: 'Me parto' },
  envidia: { emoji: '😤', label: 'Qué envidia' },
};

export interface Reaction {
  catchId: string;
  userId: string;
  kind: ReactionKind;
}

export interface Comment {
  id: string;
  catchId: string;
  userId: string;
  body: string;
  createdAt: string;
}

export interface Spot {
  id: string;
  name: string;
  water: 'mar' | 'dulce';
  note: string;
  lat: number;
  lng: number;
  /** Solo en los que añade el grupo. */
  createdBy?: string;
}
