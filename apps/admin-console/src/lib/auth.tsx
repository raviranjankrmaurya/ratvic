import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { SessionUser } from "@ratvic/types";
import { api, dataMode, tokenStore } from "@ratvic/api-client";
import { adminApi } from "./admin-api";

interface AuthState {
  user: SessionUser | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => void;
  mode: typeof dataMode;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const restore = async () => {
      const hasSession = dataMode === "mock" ? sessionStorage.getItem("ratvic.console") === "1" : Boolean(tokenStore.get());
      if (!hasSession) {
        setLoading(false);
        return;
      }
      try {
        setUser(await api.me());
      } catch {
        tokenStore.clear();
      } finally {
        setLoading(false);
      }
    };
    void restore();
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    await adminApi.login(email, password);
    if (dataMode === "mock") sessionStorage.setItem("ratvic.console", "1");
    setUser(await api.me());
  }, []);

  const signOut = useCallback(() => {
    api.logout();
    sessionStorage.removeItem("ratvic.console");
    setUser(null);
  }, []);

  const value = useMemo(() => ({ user, loading, signIn, signOut, mode: dataMode }), [user, loading, signIn, signOut]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside <AuthProvider>");
  return context;
}
