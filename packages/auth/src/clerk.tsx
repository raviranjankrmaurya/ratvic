import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { ClerkProvider, useAuth as useClerkAuth } from "@clerk/clerk-react";
import { setTokenProvider } from "@ratvic/api-client";

/**
 * Clerk is optional by design. Without a publishable key the provider renders children unchanged,
 * so the platform keeps working on its own password auth — that is the coexistence requirement.
 */
const PUBLISHABLE_KEY = (import.meta.env.VITE_CLERK_PUBLISHABLE_KEY as string | undefined)?.trim();

export const clerkConfigured = Boolean(PUBLISHABLE_KEY);

export interface ClerkSession {
  /** True when a publishable key is configured, i.e. the SSO path exists at all. */
  enabled: boolean;
  signedIn: boolean;
  signOut: () => void;
  /** Opens Clerk's hosted sign-in (hash routing, so no router coupling). */
  openSignIn: () => void;
}

const defaultSession: ClerkSession = {
  enabled: false,
  signedIn: false,
  signOut: () => undefined,
  openSignIn: () => undefined,
};

const ClerkSessionContext = createContext<ClerkSession>(defaultSession);

/** Safe anywhere: outside a Clerk provider this returns the disabled session. */
export function useClerkSession(): ClerkSession {
  return useContext(ClerkSessionContext);
}

/** Reads Clerk state and publishes it through our own context + the api-client token hook. */
function ClerkStateBridge({ onChange }: { onChange: (session: ClerkSession) => void }) {
  const { isSignedIn, getToken, signOut } = useClerkAuth();

  useEffect(() => {
    if (isSignedIn) {
      // Every request now carries a Clerk session token; our HS256 token is ignored while set.
      setTokenProvider(() => getToken());
    } else {
      setTokenProvider(null);
    }
    onChange({
      enabled: true,
      signedIn: Boolean(isSignedIn),
      signOut: () => void signOut({ redirectUrl: "/login" }),
      openSignIn: () => undefined,
    });
    return () => setTokenProvider(null);
  }, [isSignedIn, getToken, signOut, onChange]);

  return null;
}

export function ClerkProviderIfConfigured({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<ClerkSession>(
    PUBLISHABLE_KEY ? { ...defaultSession, enabled: true } : defaultSession,
  );

  const value = useMemo(() => session, [session]);

  if (!PUBLISHABLE_KEY) {
    return <ClerkSessionContext.Provider value={value}>{children}</ClerkSessionContext.Provider>;
  }

  return (
    <ClerkProvider publishableKey={PUBLISHABLE_KEY} afterSignOutUrl="/login">
      <ClerkStateBridge onChange={setSession} />
      <ClerkSessionContext.Provider value={value}>{children}</ClerkSessionContext.Provider>
    </ClerkProvider>
  );
}
