import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  useRef,
  type ReactNode,
} from 'react';
import type { Session, User } from '@/lib/db';
import { db } from '@/lib/db';
import type { Profile } from '@/lib/types';

interface AuthContextValue {
  session: Session | null;
  user: User | null;
  profile: Profile | null;
  isAdmin: boolean;
  loading: boolean;
  banned: boolean;
  refreshProfile: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const lastUserId = useRef<string | null>(null);

  const loadProfile = useCallback(async (userId: string) => {
    const { data, error } = await db.from('users').select('*').eq('id', userId).maybeSingle();
    if (!error && data) {
      setProfile(data as Profile);
    } else {
      setProfile(null);
    }
  }, []);

  const refreshProfile = useCallback(async () => {
    const { data: { user } } = await db.auth.getUser();
    if (user) await loadProfile(user.id);
  }, [loadProfile]);

  useEffect(() => {
    let mounted = true;

    const init = async () => {
      const { data: { session: s } } = await db.auth.getSession();
      if (!mounted) return;
      setSession(s);
      if (s?.user) await loadProfile(s.user.id);
      if (mounted) setLoading(false);
    };

    init();

    const { data: { subscription } } = db.auth.onAuthStateChange((_event, s) => {
      // async work wrapped to avoid onAuthStateChange deadlocks
      (async () => {
        if (!mounted) return;
        setSession(s);
        if (s?.user) {
          if (s.user.id !== lastUserId.current) {
            lastUserId.current = s.user.id;
            await loadProfile(s.user.id);
          }
        } else {
          lastUserId.current = null;
          setProfile(null);
        }
      })();
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [loadProfile]);

  // Periodically re-check ban status on the loaded profile
  useEffect(() => {
    if (!session?.user) return;
    const interval = setInterval(() => {
      (async () => {
        await refreshProfile();
      })();
    }, 60_000);
    return () => clearInterval(interval);
  }, [session?.user, refreshProfile]);

  const signOut = useCallback(async () => {
    await db.auth.signOut();
  }, []);

  const isAdmin = profile?.role === 'admin' && !profile.banned;
  const banned = profile?.banned === true;

  return (
    <AuthContext.Provider
      value={{ session, user: session?.user ?? null, profile, isAdmin, loading, banned, refreshProfile, signOut }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
