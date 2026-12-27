import exifr from 'exifr/dist/lite.esm.mjs';
import type { LatLng } from './types';

export interface PhotoInfo {
  file: File;
  /** Cuándo se hizo. Vacío si la foto no lo dice: la fecha del archivo no es de fiar. */
  takenAt: Date | null;
  at: LatLng | null;
}

/** «2026:12:26 09:12:33» es la hora del reloj de la cámara: se lee como hora local. */
export function parseExifDate(raw: unknown, now = new Date()): Date | null {
  const m = /^(\d{4}):(\d\d):(\d\d) (\d\d):(\d\d):(\d\d)/.exec(String(raw ?? ''));
  if (!m) return null;
  const [y, mo, d, h, mi, s] = m.slice(1).map(Number);
  const at = new Date(y, mo - 1, d, h, mi, s);
  return y >= 2000 && mo >= 1 && mo <= 12 && d >= 1 && d <= 31 && at <= now ? at : null;
}

/** Lee en el móvil la hora y el sitio de una foto. Nunca falla: lo que no se sepa queda vacío. */
export async function readPhotoInfo(file: File): Promise<PhotoInfo> {
  const [tags, gps] = await Promise.all([
    exifr.parse(file, { exif: true, reviveValues: false }).catch(() => undefined),
    exifr.gps(file).catch(() => undefined),
  ]);
  const { latitude: lat, longitude: lng } = gps ?? {};
  // Algunos móviles escriben 0,0 cuando no tienen ubicación.
  const known = Number.isFinite(lat) && Number.isFinite(lng) && (lat !== 0 || lng !== 0);
  return { file, takenAt: parseExifDate(tags?.DateTimeOriginal), at: known ? { lat: lat!, lng: lng! } : null };
}
