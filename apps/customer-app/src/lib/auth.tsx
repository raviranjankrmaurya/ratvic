import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { SessionUser } from "@ratvic/types";
import { api, dataMode, tokenStore } from "@ratvic/api-client";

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
    let cancelled = false;
    const restore = async () => {
      // A session is restored only when a token exists (api mode) or a demo session was chosen.
      const hasSession = dataMode === "mock" ? sessionStorage.getItem("ratvic.demo") === "1" : Boolean(tokenStore.get());
      if (!hasSession) {
        setLoading(false);
        return;
      }
      try {
        const session = await api.me();
        if (!cancelled) setUser(session);
      } catch {
        tokenStore.clear();
        sessionStorage.removeItem("ratvic.demo");
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    void restore();
    return () => {
      cancelled = true;
    };
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    const response = await api.login(email, password);
    if (dataMode === "mock") sessionStorage.setItem("ratvic.demo", "1");
    setUser(response.user);
  }, []);

  const signOut = useCallback(() => {
    api.logout();
    sessionStorage.removeItem("ratvic.demo");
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
