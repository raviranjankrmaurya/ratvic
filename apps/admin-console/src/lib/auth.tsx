import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { SessionUser } from "@ratvic/types";
import { api, dataMode, tokenStore } from "@ratvic/api-client";
import { useClerkSession } from "@ratvic/auth";
import { adminApi } from "./admin-api";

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
    const restore = async () => {
      const hasSession =
        dataMode === "mock"
          ? sessionStorage.getItem("ratvic.console") === "1"
          : Boolean(tokenStore.get()) || clerk.signedIn;
      if (!hasSession) {
        setLoading(false);
        return;
      }
      try {
        setUser(await api.me());
        setAuthError(null);
      } catch (error) {
        // A Clerk identity with no workspace must be told why, not bounced in a loop.
        if (clerk.signedIn) {
          setAuthError(error instanceof Error ? error.message : "Sign-in could not be completed.");
        } else {
          tokenStore.clear();
        }
      } finally {
        setLoading(false);
      }
    };
    void restore();
  }, [clerk.signedIn]);

  const signIn = useCallback(async (email: string, password: string) => {
    await adminApi.login(email, password);
    if (dataMode === "mock") sessionStorage.setItem("ratvic.console", "1");
    setUser(await api.me());
  }, []);

  const signOut = useCallback(() => {
    api.logout();
    sessionStorage.removeItem("ratvic.console");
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
