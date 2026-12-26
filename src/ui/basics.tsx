import { useEffect, type ReactNode } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { RARITY_LABEL, type Rarity } from '../catalog/types';
import { Icon } from './icons';

/** Título de la pestaña y del lector de pantalla para cada pantalla. */
export function usePageTitle(title: string) {
  useEffect(() => {
    document.title = title === 'Pescadex' ? title : `${title} · Pescadex`;
  }, [title]);
}

/** Vuelve a la pantalla anterior (con sus filtros) o, si se entró por un enlace directo, a `to`. */
export function BackLink({ to }: { to: string }) {
  const navigate = useNavigate();
  const { key } = useLocation();
  return (
    <Link
      to={to}
      className="back"
      onClick={(e) => {
        if (key === 'default' || e.metaKey || e.ctrlKey) return;
        e.preventDefault();
        navigate(-1);
      }}
    >
      <Icon name="volver" size={20} />
      Volver
    </Link>
  );
}

export function Loading({ what = 'Cargando…' }: { what?: string }) {
  return (
    <div role="status" className="loading">
      <span className="sr-only">{what}</span>
      <div className="skeleton tall" />
      <div className="skeleton" />
      <div className="skeleton" />
    </div>
  );
}

export function ErrorText({ children, id }: { children: ReactNode; id?: string }) {
  return (
    <p className="error" role="alert" id={id}>
      <Icon name="aviso" size={18} />
      <span>{children}</span>
    </p>
  );
}

export function RarityTag({ rarity }: { rarity: Rarity }) {
  return (
    <span className="tag rarity" style={{ ['--rc' as string]: `var(--r-${rarity})` }}>
      {RARITY_LABEL[rarity]}
    </span>
  );
}

export function Segmented<T extends string>({ label, options, value, onChange }: { label: string; options: { id: T; label: string }[]; value: T; onChange(v: T): void }) {
  return (
    <div className="segmented" role="group" aria-label={label}>
      {options.map((o) => (
        <button key={o.id} type="button" aria-pressed={value === o.id} onClick={() => onChange(o.id)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function ProgressBar({ value, max, label }: { value: number; max: number; label: string }) {
  return (
    <div className="bar" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={max} aria-valuenow={value}>
      <div style={{ width: `${max ? Math.max(value ? 2 : 0, (100 * value) / max) : 0}%` }} />
    </div>
  );
}
