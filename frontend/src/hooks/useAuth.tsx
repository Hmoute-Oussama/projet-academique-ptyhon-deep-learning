import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { adminLogin, adminMe } from '@/api/admin';
import { clearTokens, getAccessToken, onForcedLogout, setTokens } from '@/lib/tokenStore';
import type { AdminUser } from '@/types/api';

interface AuthContextValue {
  user: AdminUser | null;
  isAuthenticated: boolean;
  /** Vrai pendant la restauration de session au chargement. */
  isInitializing: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AdminUser | null>(null);
  const [isInitializing, setIsInitializing] = useState<boolean>(() => getAccessToken() !== null);

  // Restauration de session : un jeton présent en storage est revérifié.
  useEffect(() => {
    let cancelled = false;
    if (!getAccessToken()) {
      setIsInitializing(false);
      return undefined;
    }
    adminMe()
      .then((me) => {
        if (!cancelled) setUser({ id: me.id, email: me.email, full_name: me.full_name });
      })
      .catch(() => {
        if (!cancelled) {
          clearTokens();
          setUser(null);
        }
      })
      .finally(() => {
        if (!cancelled) setIsInitializing(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Déconnexion forcée (401 non récupérable géré par l'intercepteur axios).
  useEffect(() => onForcedLogout(() => setUser(null)), []);

  const login = useCallback(async (email: string, password: string) => {
    const response = await adminLogin(email, password);
    setTokens({
      accessToken: response.access_token,
      refreshToken: response.refresh_token,
    });
    setUser(response.user);
  }, []);

  const logout = useCallback(() => {
    clearTokens();
    setUser(null);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({ user, isAuthenticated: user !== null, isInitializing, login, logout }),
    [user, isInitializing, login, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth doit être utilisé à l’intérieur de <AuthProvider>.');
  }
  return context;
}
