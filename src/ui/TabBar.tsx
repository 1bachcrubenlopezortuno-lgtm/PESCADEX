import { Link, useLocation } from 'react-router-dom';
import { Icon, type IconName } from './icons';

const TABS: { to: string; label: string; icon: IconName; also?: string; primary?: boolean }[] = [
  { to: '/', label: 'Pescadex', icon: 'pescadex', also: '/especie' },
  { to: '/cuaderno', label: 'Cuaderno', icon: 'cuaderno', also: '/jornada' },
  { to: '/registrar', label: 'Registrar', icon: 'mas', primary: true },
  { to: '/ranking', label: 'Ranking', icon: 'ranking', also: '/salon' },
  { to: '/perfil', label: 'Perfil', icon: 'perfil' },
];

export function TabBar() {
  const { pathname } = useLocation();
  return (
    <nav className="tabbar" aria-label="Principal">
      {TABS.map((t) => {
        const here = pathname === t.to;
        const active = here || Boolean(t.also && pathname.startsWith(t.also));
        return (
          <Link key={t.to} to={t.to} aria-current={here ? 'page' : undefined} className={`tab${t.primary ? ' primary' : ''}${active ? ' active' : ''}`}>
            <span className="tab-icon"><Icon name={t.icon} /></span>
            <span>{t.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
