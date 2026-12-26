import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { getMyProfile } from '../data/api';
import { supabase } from '../data/supabase';
import { rememberProfile, rememberedProfile } from '../data/session';
import type { Profile } from '../data/types';
import { clearCache } from '../offline/outbox';

export type AuthStatus = 'loading' | 'signed_out' | 'needs_join' | 'member' | 'offline';

interface AuthValue {
  status: AuthStatus;
  profile: Profile | null;
  email: string | null;
  refresh(): Promise<void>;
  signOut(): Promise<void>;
}

const AuthContext = createContext<AuthValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>(() => (rememberedProfile() ? 'member' : 'loading'));
  const [profile, setProfile] = useState<Profile | null>(rememberedProfile);
  const [email, setEmail] = useState<string | null>(null);

  const load = useCallback(async () => {
    const { data, error } = await supabase.auth.getSession();
    const session = data.session;
    // Sin cobertura no se puede renovar la sesión: eso no es haber salido.
    if (!session && (error || !navigator.onLine) && rememberedProfile()) return;
    if (!session) {
      rememberProfile(null);
      setProfile(null);
      setEmail(null);
      setStatus('signed_out');
      return;
    }
    setEmail(session.user.email ?? null);
    try {
      const p = await getMyProfile();
      rememberProfile(p);
      setProfile(p);
      setStatus(p ? 'member' : 'needs_join');
    } catch {
      // Sin cobertura: ni es alguien nuevo ni hay que echar de la app a quien ya estaba dentro.
      setStatus((s) => (s === 'member' ? s : 'offline'));
    }
  }, []);

  useEffect(() => {
    void load();
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_IN' || event === 'SIGNED_OUT' || event === 'USER_UPDATED') void load();
    });
    return () => data.subscription.unsubscribe();
  }, [load]);

  const signOut = useCallback(async () => {
    await supabase.auth.signOut({ scope: 'local' });
    rememberProfile(null);
    await clearCache();
    await load();
  }, [load]);

  return (
    <AuthContext.Provider value={{ status, profile, email, refresh: load, signOut }}>{children}</AuthContext.Provider>
  );
}

export function useAuth(): AuthValue {
  const v = useContext(AuthContext);
  if (!v) throw new Error('useAuth fuera de AuthProvider');
  return v;
}
