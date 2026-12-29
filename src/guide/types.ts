export type SectionId = 'nudos' | 'montajes' | 'tecnicas' | 'cebos' | 'equipo' | 'mar' | 'seguridad';

export interface Section {
  id: SectionId;
  title: string;
  summary: string;
}

export interface Block {
  title?: string;
  text?: string;
  items?: string[];
}

/** Piezas de un montaje, de la caña hacia abajo. */
export type RigPart = 'linea' | 'plomo' | 'tope' | 'giratorio' | 'gameta' | 'anzuelo' | 'boya' | 'vinilo' | 'senuelo' | 'pluma' | 'potera' | 'pelo';

export interface Article {
  id: string;
  section: SectionId;
  title: string;
  /** Una línea: para qué sirve. */
  summary: string;
  /** Otras palabras con las que se busca. */
  keywords?: string;
  blocks?: Block[];
  /** Pasos en orden. En los nudos, cada uno lleva su dibujo en KnotArt. */
  steps?: string[];
  rig?: { part: RigPart; label: string }[];
  /** Fuentes oficiales, para lo que cambia. */
  links?: { label: string; url: string }[];
  related?: string[];
}

/** Cómo pescar una especie. */
export interface FishingTip {
  where: string;
  when: string;
  bait: string;
  /** Artículo del montaje. */
  rig: string;
  /** Artículo de la técnica. */
  tech: string;
  tip: string;
  /** Artículo que hay que leer antes: pinchos, invasoras, permisos. */
  care?: string;
}

/** De una especie que no se puede ir a pescar solo se explica cómo reconocerla y qué hacer si cae. */
export interface ProtectedTip {
  recognise: string;
  release: string;
  /** Si lo que hay que hacer no es soltarla: las invasoras no se devuelven al agua. */
  action?: string;
}
