import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { Button, Field, FormAlert, GridBackdrop, Input, Wordmark } from "@ratvic/ui";
import { dataMode } from "@ratvic/api-client";
import { useAuth } from "@/lib/auth";
import { ClerkSignInPanel } from "@ratvic/auth";

export default function Login() {
  const { signIn, authError } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await signIn(email, password);
      navigate("/overview", { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign-in failed.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="relative grid min-h-dvh place-items-center px-6">
      <GridBackdrop />
      <div className="relative w-full max-w-sm">
        <Wordmark />
        <h1 className="mt-8 text-2xl font-medium text-ink">RATVIC Console</h1>
        <p className="mt-2 text-sm text-ink-secondary">
          Platform administration. This surface requires the OWNER role; every endpoint it calls enforces that check on
          the server.
        </p>
        <div className="mt-8">
          <ClerkSignInPanel onSignedIn={() => navigate("/overview", { replace: true })} />
        </div>

        {authError ? <p className="mt-4 text-[12px] text-warning">{authError}</p> : null}

        <form onSubmit={submit} className="mt-8 space-y-4" noValidate>
          <Field label="Work email" htmlFor="email" required>
            <Input id="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </Field>
          <Field label="Password" htmlFor="password" required>
            <Input id="password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
          </Field>
          {error ? <FormAlert tone="error">{error}</FormAlert> : null}
          <Button type="submit" className="w-full" loading={busy} icon={<ArrowRight className="size-4" aria-hidden />}>
            Sign in
          </Button>
        </form>
        {dataMode === "mock" ? (
          <p className="mt-6 rounded-sm border border-warning/30 bg-warning/5 p-3 text-xs text-ink-secondary">
            Demonstration mode: any valid email and an 8+ character password.
          </p>
        ) : null}
      </div>
    </div>
  );
}
