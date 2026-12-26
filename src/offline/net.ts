/** ¿Falló por falta de conexión o de sesión caducada (y merece reintento) o porque el servidor lo rechazó? */
export function isNetworkError(e: unknown): boolean {
  if (!navigator.onLine) return true;
  const m = e instanceof Error ? e.message : String(e);
  return /failed to fetch|networkerror|network request failed|load failed|fetch failed|timeout|connection|gateway|unavailable|jwt|not_authenticated/i.test(m);
}

export function withTimeout<T>(p: Promise<T>, ms: number): Promise<T> {
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error('timeout')), ms);
    p.then(resolve, reject).finally(() => clearTimeout(t));
  });
}
