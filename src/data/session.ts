import type { Profile } from './types';

const KEY = 'pescadex.me';

/** Último perfil conocido: permite abrir la app sin cobertura. */
export function rememberedProfile(): Profile | null {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? 'null') as Profile | null;
  } catch {
    return null;
  }
}

export function rememberProfile(p: Profile | null): void {
  try {
    if (p) localStorage.setItem(KEY, JSON.stringify(p));
    else localStorage.removeItem(KEY);
  } catch {
    /* sin almacenamiento, habrá que tener conexión para entrar */
  }
}
