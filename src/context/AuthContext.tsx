import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { ensureSupabaseInitialized, getSupabaseClient } from '../lib/supabase.ts';
import { api } from '../services/api.ts';
import type { DatabaseHealth, User, UserRole } from '../types/index.ts';

interface RegisterPayload {
  name: string;
  email: string;
  password: string;
  role: UserRole;
  institution?: string;
  phone?: string;
}

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  dbHealth: DatabaseHealth | null;
  passwordRecovery: boolean;
  clearPasswordRecovery: () => void;
  refreshHealth: () => Promise<void>;
  refreshUser: () => Promise<void>;
  login: (email: string, password: string) => Promise<User>;
  register: (payload: RegisterPayload) => Promise<{ user: User; needsEmailConfirmation: boolean }>;
  logout: () => Promise<void>;
  requestPasswordReset: (email: string) => Promise<void>;
  updatePassword: (newPassword: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [dbHealth, setDbHealth] = useState<DatabaseHealth | null>(null);
  const [passwordRecovery, setPasswordRecovery] = useState(false);

  const refreshHealth = useCallback(async () => {
    try {
      const database = await ensureSupabaseInitialized();
      setDbHealth(database);
    } catch {
      setDbHealth({
        configured: false,
        connected: false,
        state: 'error',
        dbName: 'Supabase PostgreSQL',
        message: 'Unable to check Supabase database connection.',
      });
    }
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const database = await ensureSupabaseInitialized();
      setDbHealth(database);
      if (!database.connected) {
        setUser(null);
        return;
      }
      const res = await api.auth.me();
      setUser(res.user);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let unsubscribe: (() => void) | undefined;
    let active = true;

    async function init() {
      await refreshUser();
      if (!active) return;

      const client = getSupabaseClient();
      if (client) {
        const { data } = client.auth.onAuthStateChange((event) => {
          if (event === 'PASSWORD_RECOVERY') {
            setPasswordRecovery(true);
          }
          if (event === 'SIGNED_OUT') {
            setUser(null);
            setPasswordRecovery(false);
          } else if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED' || event === 'USER_UPDATED') {
            void api.auth.me().then((res) => {
              if (active) setUser(res.user);
            });
          }
        });
        unsubscribe = () => data.subscription.unsubscribe();
      }
    }

    void init();

    return () => {
      active = false;
      if (unsubscribe) unsubscribe();
    };
  }, [refreshUser]);

  const login = useCallback(async (email: string, password: string) => {
    const res = await api.auth.login({ email, password });
    setUser(res.user);
    return res.user;
  }, []);

  const register = useCallback(async (payload: RegisterPayload) => {
    const res = await api.auth.register(payload);
    if (!res.needsEmailConfirmation) {
      setUser(res.user);
    }
    return res;
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.auth.logout();
    } finally {
      setUser(null);
      setPasswordRecovery(false);
    }
  }, []);

  const requestPasswordReset = useCallback(async (email: string) => {
    await api.auth.requestPasswordReset(email);
  }, []);

  const updatePassword = useCallback(async (newPassword: string) => {
    await api.auth.updatePassword(newPassword);
    setPasswordRecovery(false);
  }, []);

  const clearPasswordRecovery = useCallback(() => {
    setPasswordRecovery(false);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        dbHealth,
        passwordRecovery,
        clearPasswordRecovery,
        refreshHealth,
        refreshUser,
        login,
        register,
        logout,
        requestPasswordReset,
        updatePassword,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
