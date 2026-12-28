import type { ReactNode } from 'react';

const PATHS = {
  pescadex: <><rect x="4" y="3" width="16" height="18" rx="3" /><circle cx="12" cy="10" r="3" /><path d="M8 17h8" /></>,
  cuaderno: <><path d="M6 3h10l3 3v15H6z" /><path d="M9 10h7M9 14h7M9 18h4" /></>,
  guia: <path d="M12 6c-2-1.5-5-2-9-2v14c4 0 7 .5 9 2 2-1.5 5-2 9-2V4c-4 0-7 .5-9 2zM12 6v14" />,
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
  subir: <path d="M12 20V6M6 11l6-6 6 6" />,
  grupo: <><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20c.7-4 3.3-6 6.5-6s5.800 2 6.500 6" /><path d="M16 4.800a3.500 3.500 0 010 6.400M18 14.500c2 .8 3.200 2.700 3.600 5.500" /></>,
  mapa: <><path d="M9 4L3 6.500V20l6-2.500 6 2.500 6-2.500V4l-6 2.500z" /><path d="M9 4v13.500M15 6.500V20" /></>,
  editar: <path d="M4 20l1-4.500L16 4.500l3.500 3.500-11 11zM13.500 7l3.500 3.500" />,
  cana: <><path d="M4 21L17 4M7.5 16.500l2.500 2" /><path d="M17 4c3 3 3.500 7 3 11" /><circle cx="20" cy="17" r="1.500" /></>,
  comentario: <path d="M4 5h16v11h-9l-5 4v-4H4z" />,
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
