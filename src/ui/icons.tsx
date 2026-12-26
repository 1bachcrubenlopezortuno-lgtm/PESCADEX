import type { ReactNode } from 'react';

const PATHS = {
  pescadex: <><rect x="4" y="3" width="16" height="18" rx="3" /><circle cx="12" cy="10" r="3" /><path d="M8 17h8" /></>,
  cuaderno: <><path d="M6 3h10l3 3v15H6z" /><path d="M9 10h7M9 14h7M9 18h4" /></>,
  mas: <path d="M12 5v14M5 12h14" />,
  ranking: <path d="M9 21V8h6v13M3 21v-8h6M15 21V11h6v10M2 21h20" />,
  perfil: <><circle cx="12" cy="8" r="4" /><path d="M4 21c1-5 5-7 8-7s7 2 8 7" /></>,
  volver: <path d="M15 5l-7 7 7 7" />,
  siguiente: <path d="M9 5l7 7-7 7" />,
  buscar: <><circle cx="11" cy="11" r="7" /><path d="M16.5 16.5L21 21" /></>,
  filtros: <path d="M4 7h16M7 12h10M10 17h4" />,
  camara: <><path d="M4 8h3l2-3h6l2 3h3v11H4z" /><circle cx="12" cy="13" r="3.5" /></>,
  cerrar: <path d="M6 6l12 12M18 6L6 18" />,
  candado: <><rect x="5" y="11" width="14" height="9" rx="2" /><path d="M8 11V8a4 4 0 018 0v3" /></>,
  aviso: <><path d="M12 4l9 16H3z" /><path d="M12 10v4M12 17v.01" /></>,
  sitio: <><path d="M12 21c5-6 7-9 7-12a7 7 0 10-14 0c0 3 2 6 7 12z" /><circle cx="12" cy="9" r="2.5" /></>,
  ok: <path d="M5 12l5 5 9-10" />,
} satisfies Record<string, ReactNode>;

export type IconName = keyof typeof PATHS;

/** Icono decorativo: el significado va siempre en el texto que lo acompaña. */
export function Icon({ name, size = 24 }: { name: IconName; size?: number }) {
  return (
    <svg className="icon" viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      {PATHS[name]}
    </svg>
  );
}
