import {
  createContext,
  forwardRef,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { AlertTriangle, CheckCircle2, Info, Loader2, X } from "lucide-react";
import { cn } from "../lib/cn";
import { Button } from "./primitives";

/* ------------------------------------------------------------------ modal */

export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  size = "md",
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children?: ReactNode;
  footer?: ReactNode;
  size?: "sm" | "md" | "lg";
}) {
  const ref = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const descId = useId();
  // onClose is usually an inline arrow, so its identity changes on every parent render (every
  // keystroke). Keeping it in a ref lets the effect below depend on `open` alone — otherwise it
  // re-runs mid-typing, restores body scroll and moves focus, which can dismiss the dialog when
  // the next keystroke is a space.
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCloseRef.current();
      if (e.key === "Tab" && ref.current) {
        const nodes = ref.current.querySelectorAll<HTMLElement>('a[href],button:not([disabled]),input,select,textarea,[tabindex]:not([tabindex="-1"])');
        if (!nodes.length) return;
        const first = nodes[0];
        const last = nodes[nodes.length - 1];
        if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        } else if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        }
      }
    };
    document.addEventListener("keydown", onKey);
    const previous = document.activeElement as HTMLElement | null;
    document.body.style.overflow = "hidden";
    // Focus the first real field once, and never steal focus from something already inside the
    // panel — the close button must not receive keystrokes meant for the form.
    const focusTimer = window.setTimeout(() => {
      const panel = ref.current;
      if (!panel || panel.contains(document.activeElement)) return;
      panel.querySelector<HTMLElement>("input, textarea, select, [href], button:not([aria-label='Close dialog'])")?.focus();
    }, 30);
    return () => {
      document.removeEventListener("keydown", onKey);
      window.clearTimeout(focusTimer);
      document.body.style.overflow = "";
      previous?.focus?.();
    };
  }, [open]);

  return createPortal(
    <AnimatePresence>
      {open ? (
        <div className="fixed inset-0 z-[60] grid place-items-center p-4">
          <motion.div
            className="absolute inset-0 bg-bg/80 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            aria-hidden
          />
          <motion.div
            ref={ref}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            aria-describedby={description ? descId : undefined}
            initial={{ opacity: 0, y: 12, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.99 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className={cn(
              "relative flex max-h-[90dvh] w-full flex-col overflow-hidden rounded-lg border border-line bg-surface shadow-lg",
              size === "sm" ? "max-w-sm" : size === "lg" ? "max-w-2xl" : "max-w-lg",
            )}
          >
            <div className="flex shrink-0 items-start justify-between gap-4 border-b border-line px-5 py-4">
              <div>
                <h2 id={titleId} className="text-base font-medium text-ink">
                  {title}
                </h2>
                {description ? (
                  <p id={descId} className="mt-1 text-sm text-ink-secondary">
                    {description}
                  </p>
                ) : null}
              </div>
              <button type="button" onClick={onClose} aria-label="Close dialog" className="rounded-sm p-1 text-ink-muted hover:bg-surface-elevated hover:text-ink">
                <X className="size-4" aria-hidden />
              </button>
            </div>
            {/* Long content (an image crop preview, for instance) must scroll inside the panel:
                otherwise the footer actions end up below the viewport with no way to reach them. */}
            {children ? <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">{children}</div> : null}
            {footer ? <div className="flex shrink-0 justify-end gap-2 border-t border-line bg-bg/40 px-5 py-3">{footer}</div> : null}
          </motion.div>
        </div>
      ) : null}
    </AnimatePresence>,
    document.body,
  );
}

/* ----------------------------------------------------------------- drawer */

export function Drawer({
  open,
  onClose,
  title,
  children,
  footer,
  side = "right",
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  footer?: ReactNode;
  side?: "right" | "left";
}) {
  const titleId = useId();
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCloseRef.current();
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open]);

  return createPortal(
    <AnimatePresence>
      {open ? (
        <div className="fixed inset-0 z-[60]">
          <motion.div className="absolute inset-0 bg-bg/80 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} aria-hidden />
          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            initial={{ x: side === "right" ? "100%" : "-100%" }}
            animate={{ x: 0 }}
            exit={{ x: side === "right" ? "100%" : "-100%" }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className={cn("absolute inset-y-0 flex w-full max-w-md flex-col border-line bg-surface", side === "right" ? "right-0 border-l" : "left-0 border-r")}
          >
            <div className="flex items-center justify-between border-b border-line px-5 py-4">
              <h2 id={titleId} className="text-base font-medium text-ink">
                {title}
              </h2>
              <button type="button" onClick={onClose} aria-label="Close panel" className="rounded-sm p-1 text-ink-muted hover:bg-surface-elevated hover:text-ink">
                <X className="size-4" aria-hidden />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-5 py-4">{children}</div>
            {footer ? <div className="border-t border-line px-5 py-3">{footer}</div> : null}
          </motion.aside>
        </div>
      ) : null}
    </AnimatePresence>,
    document.body,
  );
}

/* ------------------------------------------------------------ form fields */

const fieldBase =
  "w-full rounded-sm border bg-bg px-3 py-2.5 text-sm text-ink placeholder:text-ink-muted transition-colors focus:border-accent/60 focus:outline-none focus:ring-1 focus:ring-accent/40 disabled:opacity-60";

export function Field({
  label,
  htmlFor,
  error,
  hint,
  required,
  children,
  className,
}: {
  label: string;
  htmlFor: string;
  error?: string;
  hint?: string;
  required?: boolean;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("space-y-1.5", className)}>
      <label htmlFor={htmlFor} className="flex items-center gap-1 text-[13px] text-ink">
        {label}
        {required ? (
          <span className="text-error" aria-hidden>
            *
          </span>
        ) : null}
      </label>
      {children}
      {hint && !error ? <p className="text-xs text-ink-muted">{hint}</p> : null}
      {error ? (
        <p id={`${htmlFor}-error`} role="alert" className="flex items-center gap-1.5 text-xs text-error">
          <AlertTriangle className="size-3" aria-hidden /> {error}
        </p>
      ) : null}
    </div>
  );
}

/**
 * Input, Textarea and Select forward refs deliberately: React Hook Form registers a
 * field by attaching a ref, so a component that swallows the ref silently breaks every
 * form on every surface (validation then reports "Required" on filled fields).
 */
export const Input = forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean }>(
  function Input({ invalid, className, ...rest }, ref) {
    return <input ref={ref} aria-invalid={invalid || undefined} className={cn(fieldBase, invalid ? "border-error/70" : "border-line", className)} {...rest} />;
  },
);

export const Textarea = forwardRef<HTMLTextAreaElement, React.TextareaHTMLAttributes<HTMLTextAreaElement> & { invalid?: boolean }>(
  function Textarea({ invalid, className, ...rest }, ref) {
    return <textarea ref={ref} aria-invalid={invalid || undefined} className={cn(fieldBase, "min-h-28 resize-y", invalid ? "border-error/70" : "border-line", className)} {...rest} />;
  },
);

export const Select = forwardRef<HTMLSelectElement, React.SelectHTMLAttributes<HTMLSelectElement> & { invalid?: boolean }>(
  function Select({ invalid, className, children, ...rest }, ref) {
    return (
      <select ref={ref} aria-invalid={invalid || undefined} className={cn(fieldBase, "appearance-none pr-8", invalid ? "border-error/70" : "border-line", className)} {...rest}>
        {children}
      </select>
    );
  },
);

export const Checkbox = forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement> & { label: ReactNode; id: string; error?: string }>(
  function Checkbox({ label, id, error, ...rest }, ref) {
  return (
    <div>
      <div className="flex items-start gap-2.5">
        <input
          ref={ref}
          id={id}
          type="checkbox"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          className="mt-0.5 size-4 shrink-0 rounded-xs border border-line-strong bg-bg accent-[var(--rv-accent)]"
          {...rest}
        />
        <label htmlFor={id} className="text-[13px] leading-relaxed text-ink-secondary">
          {label}
        </label>
      </div>
      {error ? (
        <p id={`${id}-error`} role="alert" className="mt-1.5 text-xs text-error">
          {error}
        </p>
      ) : null}
    </div>
  );
  },
);

export function FormAlert({ tone, children }: { tone: "error" | "success" | "info"; children: ReactNode }) {
  const styles = {
    error: "border-error/30 bg-error/10 text-error",
    success: "border-success/30 bg-success/10 text-success",
    info: "border-line bg-surface text-ink-secondary",
  }[tone];
  return (
    <div role={tone === "error" ? "alert" : "status"} className={cn("flex items-start gap-2 rounded-sm border px-3 py-2.5 text-[13px]", styles)}>
      {tone === "error" ? <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden /> : tone === "success" ? <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden /> : <Info className="mt-0.5 size-4 shrink-0" aria-hidden />}
      <span className="leading-relaxed">{children}</span>
    </div>
  );
}

/* ------------------------------------------------------------------ toast */

type Toast = { id: number; title: string; description?: string; tone: "success" | "error" | "info" };
type ToastContextValue = { push: (t: Omit<Toast, "id">) => void };
const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const push = useCallback((t: Omit<Toast, "id">) => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { ...t, id }]);
    window.setTimeout(() => setToasts((prev) => prev.filter((x) => x.id !== id)), 5000);
  }, []);
  const value = useMemo(() => ({ push }), [push]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      {createPortal(
        <div aria-live="polite" aria-atomic="false" className="pointer-events-none fixed bottom-5 right-5 z-[70] flex w-full max-w-sm flex-col gap-2">
          <AnimatePresence>
            {toasts.map((t) => (
              <motion.div
                key={t.id}
                initial={{ opacity: 0, y: 10, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 6, scale: 0.98 }}
                className="pointer-events-auto rounded-sm border border-line bg-surface-elevated p-3.5 shadow-lg"
              >
                <div className="flex items-start gap-2.5">
                  {t.tone === "success" ? <CheckCircle2 className="mt-0.5 size-4 text-success" aria-hidden /> : t.tone === "error" ? <AlertTriangle className="mt-0.5 size-4 text-error" aria-hidden /> : <Info className="mt-0.5 size-4 text-accent" aria-hidden />}
                  <div className="min-w-0">
                    <p className="text-[13px] font-medium text-ink">{t.title}</p>
                    {t.description ? <p className="mt-0.5 text-xs leading-relaxed text-ink-secondary">{t.description}</p> : null}
                  </div>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>,
        document.body,
      )}
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used inside <ToastProvider>");
  return ctx;
}

/* --------------------------------------------------------- states/skeleton */

export function LoadingSkeleton({ rows = 4, className, label = "Loading" }: { rows?: number; className?: string; label?: string }) {
  return (
    <div role="status" aria-live="polite" aria-busy="true" className={cn("space-y-2.5", className)}>
      <span className="sr-only">{label}</span>
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="h-11 animate-pulse rounded-sm border border-line bg-surface" style={{ animationDelay: `${i * 80}ms` }} />
      ))}
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
  icon: Icon = Info,
}: {
  title: string;
  description: string;
  action?: ReactNode;
  icon?: React.ComponentType<{ className?: string }>;
}) {
  return (
    <div className="grid place-items-center rounded-lg border border-dashed border-line bg-surface/40 px-6 py-16 text-center">
      <span className="grid size-10 place-items-center rounded-full border border-line text-ink-muted">
        <Icon className="size-4" aria-hidden />
      </span>
      <h3 className="mt-4 text-base text-ink">{title}</h3>
      <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-ink-secondary">{description}</p>
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}

export function ErrorState({
  title = "Something went wrong",
  description,
  onRetry,
}: {
  title?: string;
  description: string;
  onRetry?: () => void;
}) {
  return (
    <div role="alert" className="rounded-lg border border-error/30 bg-error/5 px-6 py-8">
      <div className="flex items-start gap-3">
        <AlertTriangle className="mt-0.5 size-5 text-error" aria-hidden />
        <div>
          <h3 className="text-base text-ink">{title}</h3>
          <p className="mt-1.5 max-w-lg text-sm leading-relaxed text-ink-secondary">{description}</p>
          {onRetry ? (
            <Button variant="secondary" size="sm" className="mt-4" onClick={onRetry}>
              Try again
            </Button>
          ) : null}
        </div>
      </div>
    </div>
  );
}

export function Spinner({ label = "Loading" }: { label?: string }) {
  return (
    <span role="status" className="inline-flex items-center gap-2 text-sm text-ink-secondary">
      <Loader2 className="size-4 animate-spin" aria-hidden />
      {label}
    </span>
  );
}
