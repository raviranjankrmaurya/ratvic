import { useState } from "react";
import { SignIn } from "@clerk/clerk-react";
import { Button, Divider, Modal } from "@ratvic/ui";
import { useClerkSession } from "./clerk";

/**
 * The SSO half of the sign-in screen. Renders nothing when Clerk is not configured, so the
 * password form below it stays the only option on an install without Clerk keys.
 */
export function ClerkSignInPanel({ onSignedIn }: { onSignedIn?: () => void }) {
  const { enabled, signedIn } = useClerkSession();
  const [open, setOpen] = useState(false);

  if (!enabled) return null;

  if (signedIn) {
    return (
      <Button type="button" className="w-full" onClick={onSignedIn}>
        Continue to your workspace
      </Button>
    );
  }

  return (
    <div className="space-y-4">
      <Button type="button" variant="secondary" className="w-full" onClick={() => setOpen(true)}>
        Continue with Google or Microsoft
      </Button>
      <div className="flex items-center gap-3">
        <Divider className="flex-1" />
        <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-ink-muted">or use a password</span>
        <Divider className="flex-1" />
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title="Sign in with SSO" size="sm">
        <SignIn routing="hash" />
      </Modal>
    </div>
  );
}
