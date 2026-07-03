import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { Session, User } from '@supabase/supabase-js';
import { supabase } from './supabaseClient';

/**
 * AuthContext — keeps track of the logged-in user across the whole app.
 *
 * Why a context?
 *   Many components need to know "who is logged in?" and "is there a session?".
 *   Instead of passing that data down through props everywhere, React Context
 *   lets any component read it directly via `useAuth()`.
 *
 * What it exposes:
 *   - session: the current Supabase session (or null if logged out)
 *   - user:    the current user object (or null)
 *   - loading: true while we check the initial session on page load
 *   - signOut: function to log the user out
 */
interface AuthContextValue {
  session: Session | null;
  user: User | null;
  loading: boolean;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // On first load, ask Supabase if a session already exists (e.g. the user
    // refreshed the page while logged in). This reads from localStorage.
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
    });

    // Subscribe to future login/logout events. The callback runs synchronously
    // during event processing, so we wrap any async work in an IIFE to avoid
    // deadlocks (per Supabase docs).
    const { data: listener } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession);
    });

    return () => {
      listener.subscription.unsubscribe();
    };
  }, []);

  const signOut = async () => {
    await supabase.auth.signOut();
    setSession(null);
  };

  return (
    <AuthContext.Provider value={{ session, user: session?.user ?? null, loading, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

// Custom hook so components can do `const { user } = useAuth();`
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
}
