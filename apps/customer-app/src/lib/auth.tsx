import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { SessionUser } from "@ratvic/types";
import { api, dataMode, tokenStore } from "@ratvic/api-client";
import { useClerkSession } from "@ratvic/auth";

interface AuthState {
  user: SessionUser | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => void;
  /** Message from a failed restore, e.g. a Clerk identity that has no workspace yet. */
  authError: string | null;
  mode: typeof dataMode;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);
  // Clerk is optional: with no publishable key this reports { enabled: false, signedIn: false }.
  const clerk = useClerkSession();

  useEffect(() => {
    let cancelled = false;
    const restore = async () => {
      // A session is restored only when a token exists (api mode) or a demo session was chosen.
      const hasSession =
        dataMode === "mock"
          ? sessionStorage.getItem("ratvic.demo") === "1"
          : Boolean(tokenStore.get()) || clerk.signedIn;
      if (!hasSession) {
        setLoading(false);
        return;
      }
      try {
        const session = await api.me();
        if (!cancelled) {
          setUser(session);
          setAuthError(null);
        }
      } catch (error) {
        // A Clerk user with no workspace must see why, not a silent redirect loop.
        if (clerk.signedIn) {
          if (!cancelled) setAuthError(error instanceof Error ? error.message : "Sign-in could not be completed.");
        } else {
          tokenStore.clear();
          sessionStorage.removeItem("ratvic.demo");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    void restore();
    return () => {
      cancelled = true;
    };
  }, [clerk.signedIn]);

  const signIn = useCallback(async (email: string, password: string) => {
    const response = await api.login(email, password);
    if (dataMode === "mock") sessionStorage.setItem("ratvic.demo", "1");
    setUser(response.user);
  }, []);

  const signOut = useCallback(() => {
    api.logout();
    sessionStorage.removeItem("ratvic.demo");
    if (clerk.signedIn) clerk.signOut();
    setUser(null);
  }, [clerk]);

  const value = useMemo(
    () => ({ user, loading, signIn, signOut, authError, mode: dataMode }),
    [user, loading, signIn, signOut, authError],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside <AuthProvider>");
  return context;
}
