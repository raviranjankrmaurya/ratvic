import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useLocation, useNavigate } from "react-router-dom";
import { ArrowRight, ShieldCheck } from "lucide-react";
import { Button, Field, FormAlert, GridBackdrop, Input, Wordmark } from "@ratvic/ui";
import { loginSchema, type LoginInput } from "@ratvic/validation";
import { dataMode } from "@ratvic/api-client";
import { useAuth } from "@/lib/auth";
import { ClerkSignInPanel } from "@ratvic/auth";

export default function Login() {
  const { signIn, authError } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [error, setError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginInput>({ resolver: zodResolver(loginSchema), defaultValues: { email: "", password: "" } });

  const onSubmit = async (values: LoginInput) => {
    setError(null);
    try {
      await signIn(values.email, values.password);
      const from = (location.state as { from?: string } | null)?.from;
      navigate(from ?? "/overview", { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign-in failed. Check your details and try again.");
    }
  };

  return (
    <div className="relative grid min-h-dvh place-items-center px-6">
      <GridBackdrop />
      <div className="relative w-full max-w-sm">
        <Wordmark />
        <h1 className="mt-8 text-2xl font-medium tracking-[-0.02em] text-ink">Sign in to your workspace</h1>
        <p className="mt-2 text-sm text-ink-secondary">
          Reconciliation, approvals and audit for your organisation. Access is limited to members of your organisation.
        </p>

        <div className="mt-8">
          <ClerkSignInPanel onSignedIn={() => navigate("/overview", { replace: true })} />
        </div>

        {authError ? <p className="mt-4 text-[12px] text-warning">{authError}</p> : null}

        <form onSubmit={handleSubmit(onSubmit)} className="mt-8 space-y-4" noValidate>
          <Field label="Work email" htmlFor="email" required error={errors.email?.message}>
            <Input id="email" type="email" autoComplete="email" invalid={Boolean(errors.email)} placeholder="you@company.com" {...register("email")} />
          </Field>
          <Field label="Password" htmlFor="password" required error={errors.password?.message}>
            <Input id="password" type="password" autoComplete="current-password" invalid={Boolean(errors.password)} {...register("password")} />
          </Field>
          {error ? <FormAlert tone="error">{error}</FormAlert> : null}
          <Button type="submit" className="w-full" loading={isSubmitting} disabled={isSubmitting} icon={<ArrowRight className="size-4" aria-hidden />}>
            {isSubmitting ? "Signing in…" : "Sign in"}
          </Button>
        </form>

        <div className="mt-8 flex items-start gap-2 border-t border-line pt-5 text-xs leading-relaxed text-ink-muted">
          <ShieldCheck className="mt-0.5 size-3.5 shrink-0 text-accent" aria-hidden />
          <p>
            Sessions are bearer-token based and expire after 30 minutes. Every sensitive action is written to the audit
            log with the actor, the record and the rule version.
          </p>
        </div>

        {dataMode === "mock" ? (
          <div className="mt-5 rounded-sm border border-warning/30 bg-warning/5 p-3 text-xs leading-relaxed text-ink-secondary">
            <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-warning">Demonstration mode</p>
            <p className="mt-1.5">
              This build runs on the in-memory demonstration adapter. Sign in with any valid email and a password of 8+
              characters. No data leaves your browser.
            </p>
          </div>
        ) : null}
      </div>
    </div>
  );
}
