import { useEffect, useLayoutEffect, useRef, type ReactNode, type RefObject } from 'react';
import { BrowserRouter, Link, Navigate, Outlet, Route, Routes, useLocation, useNavigationType } from 'react-router-dom';
import { AuthProvider, useAuth, type AuthStatus } from './auth/AuthProvider';
import { CatalogProvider } from './catalog/CatalogProvider';
import { JoinPage } from './auth/JoinPage';
import { LoginPage } from './auth/LoginPage';
import { CatchPage } from './catches/CatchPage';
import { RegisterPage } from './catches/RegisterPage';
import { ArticlePage } from './guide/ArticlePage';
import { GuidePage } from './guide/GuidePage';
import { MapPage } from './map/MapPage';
import { SyncBar } from './offline/SyncBar';
import { NotebookPage } from './outings/NotebookPage';
import { OutingPage } from './outings/OutingPage';
import { PescadexPage } from './pescadex/PescadexPage';
import { SpeciesPage } from './pescadex/SpeciesPage';
import { ProfilePage } from './profile/ProfilePage';
import { GroupPage } from './group/GroupPage';
import { RankingPage } from './ranking/RankingPage';
import { ErrorText, Loading } from './ui/basics';
import { TabBar } from './ui/TabBar';

const HOME: Record<Exclude<AuthStatus, 'loading' | 'offline'>, string> = { signed_out: '/login', needs_join: '/unirse', member: '/' };

function Gate({ want, children }: { want: AuthStatus; children: ReactNode }) {
  const { status, refresh, signOut } = useAuth();
  if (status === 'loading') return <main className="content"><Loading /></main>;
  if (status === 'offline')
    return (
      <main className="content auth-page">
        <h1>Sin conexión</h1>
        <ErrorText>No hay conexión con la Pescadex. Comprueba la cobertura y vuelve a intentarlo.</ErrorText>
        <button className="btn block" onClick={() => void refresh()}>Reintentar</button>
        <button className="btn secondary block" onClick={() => void signOut()}>Cerrar sesión</button>
      </main>
    );
  if (status !== want) return <Navigate to={HOME[status]} replace />;
  return <>{children}</>;
}

/** Al cambiar de pantalla: foco al contenido y arriba del todo; al volver atrás, donde estabas. */
function useScreenChange(main: RefObject<HTMLElement>) {
  const { pathname, key } = useLocation();
  const type = useNavigationType();
  const positions = useRef(new Map<string, number>());
  const current = useRef(key);
  const lastPath = useRef(pathname);

  useEffect(() => {
    window.history.scrollRestoration = 'manual';
    const save = () => positions.current.set(current.current, window.scrollY);
    window.addEventListener('scroll', save, { passive: true });
    return () => window.removeEventListener('scroll', save);
  }, []);

  useLayoutEffect(() => {
    current.current = key;
    if (lastPath.current === pathname) return;
    lastPath.current = pathname;
    main.current?.focus({ preventScroll: true });
    window.scrollTo(0, type === 'POP' ? (positions.current.get(key) ?? 0) : 0);
  }, [pathname, key, type, main]);
}

function Shell() {
  const main = useRef<HTMLElement>(null);
  useScreenChange(main);
  return (
    <div className="shell">
      <a className="skip" href="#contenido" onClick={(e) => { e.preventDefault(); main.current?.focus(); }}>Saltar al contenido</a>
      <SyncBar />
      <main className="content" id="contenido" ref={main} tabIndex={-1}>
        <Outlet />
      </main>
      <TabBar />
    </div>
  );
}

export function AppRoutes() {
  return (
    <CatalogProvider>
    <Routes>
      <Route path="/login" element={<Gate want="signed_out"><LoginPage /></Gate>} />
      <Route path="/unirse" element={<Gate want="needs_join"><JoinPage /></Gate>} />
      <Route element={<Gate want="member"><Shell /></Gate>}>
        <Route path="/" element={<PescadexPage />} />
        <Route path="/especie/:id" element={<SpeciesPage />} />
        <Route path="/guia" element={<GuidePage />} />
        <Route path="/guia/:id" element={<ArticlePage />} />
        <Route path="/cuaderno" element={<NotebookPage />} />
        <Route path="/jornada/:id" element={<OutingPage />} />
        <Route path="/registrar" element={<RegisterPage />} />
        <Route path="/captura/:id" element={<CatchPage />} />
        <Route path="/grupo" element={<GroupPage />} />
        <Route path="/mapa" element={<MapPage />} />
        <Route path="/ranking" element={<RankingPage />} />
        <Route path="/perfil" element={<ProfilePage />} />
        <Route path="/perfil/:userId" element={<ProfilePage />} />
        <Route path="*" element={<><h1>Esta página no existe</h1><Link className="btn" to="/">Ir a la Pescadex</Link></>} />
      </Route>
    </Routes>
    </CatalogProvider>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}
