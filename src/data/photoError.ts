/** El dispositivo no sabe leer la imagen (típico: HEIC de iPhone abierto en un ordenador). */
export class UnreadablePhoto extends Error {
  constructor(readonly reason?: unknown) {
    super('unreadable_photo');
  }
}

export const UNREADABLE = 'Este dispositivo no puede abrir la foto. Si es de iPhone (HEIC), súbela desde el móvil o pásala antes a JPG.';

/** Explica qué ha pasado con una foto y qué hacer. El motivo del servidor va al final: ayuda a diagnosticar. */
export function photoErrorText(err: unknown): string {
  if (err instanceof UnreadablePhoto) return UNREADABLE;
  return `Puede ser la conexión: inténtalo de nuevo${err instanceof Error && err.message ? ` (${err.message})` : ''}.`;
}
