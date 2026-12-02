import { forwardRef, type ButtonHTMLAttributes, type HTMLAttributes, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, Loader2 } from "lucide-react";
import { cn } from "../lib/cn";

/* ------------------------------------------------------------------ layout */

export function Container({ className, children, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn("mx-auto w-full max-w-container px-6 md:px-8", className)} {...rest}>
      {children}
    </div>
  );
}

export function Section({
  className,
  children,
  id,
  as: As = "section",
}: {
  className?: string;
  children: ReactNode;
  id?: string;
  as?: "section" | "div" | "article" | "aside";
}) {
  return (
    <As id={id} className={cn("py-section", className)}>
      {children}
    </As>
  );
}

export function Divider({ className }: { className?: string }) {
  return <hr className={cn("border-0 border-t border-line", className)} />;
}

/* ------------------------------------------------------------------ labels */

export function Eyebrow({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <p className={cn("flex items-center gap-2.5 font-mono text-eyebrow uppercase text-ink-secondary", className)}>
      <span aria-hidden className="inline-block size-1.5 rounded-full bg-accent" />
      {children}
    </p>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  description,
  align = "left",
  as: As = "h2",
  className,
  actions,
}: {
  eyebrow?: string;
  title: ReactNode;
  description?: ReactNode;
  align?: "left" | "center";
  as?: "h1" | "h2" | "h3";
  className?: string;
  actions?: ReactNode;
}) {
  return (
    <div
      className={cn(
        "flex flex-col gap-6",
        align === "center" ? "items-center text-center" : "md:flex-row md:items-end md:justify-between",
        className,
      )}
    >
      <div className={cn("max-w-3xl", align === "center" && "mx-auto")}>
        {eyebrow ? <Eyebrow className={cn(align === "center" && "justify-center")}>{eyebrow}</Eyebrow> : null}
        <As className={cn("mt-5 text-display-md text-ink", align === "center" && "mx-auto max-w-2xl")}>{title}</As>
        {description ? (
          <p className={cn("mt-5 max-w-2xl text-body-lg text-ink-secondary", align === "center" && "mx-auto")}>
            {description}
          </p>
        ) : null}
      </div>
      {actions ? <div className="shrink-0">{actions}</div> : null}
    </div>
  );
}

export function Badge({
  children,
  tone = "neutral",
  className,
}: {
  children: ReactNode;
  tone?: "neutral" | "accent" | "primary" | "success" | "warning" | "error";
  className?: string;
}) {
  const tones: Record<string, string> = {
    neutral: "border-line bg-surface text-ink-secondary",
    accent: "border-accent/30 bg-accent/10 text-accent",
    primary: "border-primary/40 bg-primary/15 text-ink",
    success: "border-success/30 bg-success/10 text-success",
    warning: "border-warning/30 bg-warning/10 text-warning",
    error: "border-error/30 bg-error/10 text-error",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.12em]",
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

/* ----------------------------------------------------------------- buttons */

type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";
type ButtonSize = "sm" | "md" | "lg";

const buttonBase =
  "group inline-flex items-center justify-center gap-2 rounded-sm font-medium transition-all duration-200 ease-smooth disabled:pointer-events-none disabled:opacity-50";

const buttonVariants: Record<ButtonVariant, string> = {
  primary:
    "bg-accent text-[#06110d] hover:bg-[#54e8a8] active:translate-y-px shadow-[0_1px_0_rgba(255,255,255,0.18)_inset]",
  secondary:
    "border border-line-strong bg-transparent text-ink hover:border-accent/60 hover:bg-accent/5 active:translate-y-px",
  ghost: "text-ink-secondary hover:bg-surface hover:text-ink",
  danger: "bg-error text-white hover:bg-[#f05252] active:translate-y-px",
};

const buttonSizes: Record<ButtonSize, string> = {
  sm: "h-9 px-3.5 text-[13px]",
  md: "h-11 px-5 text-sm",
  lg: "h-12 px-6 text-[15px]",
};

type ButtonProps = {
  variant?: ButtonVariant;
  size?: ButtonSize;
  href?: string;
  external?: boolean;
  loading?: boolean;
  icon?: ReactNode;
  children: ReactNode;
} & Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children">;

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = "primary", size = "md", href, external, loading, icon, className, children, ...rest },
  ref,
) {
  const classes = cn(buttonBase, buttonVariants[variant], buttonSizes[size], className);
  const content = (
    <>
      {loading ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
      <span>{children}</span>
      {icon}
    </>
  );

  if (href) {
    if (external) {
      return (
        <a href={href} className={classes} target="_blank" rel="noreferrer noopener">
          {content}
        </a>
      );
    }
    return (
      <Link to={href} className={classes}>
        {content}
      </Link>
    );
  }
  return (
    <button ref={ref} className={classes} aria-busy={loading || undefined} disabled={rest.disabled || loading} {...rest}>
      {content}
    </button>
  );
});

export function PrimaryButton(props: Omit<ButtonProps, "variant">) {
  return <Button variant="primary" icon={<ArrowUpRight className="size-4 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden />} {...props} />;
}

export function SecondaryButton(props: Omit<ButtonProps, "variant">) {
  return <Button variant="secondary" {...props} />;
}

/* ------------------------------------------------------------------- cards */

export function Card({ className, children, interactive, ...rest }: HTMLAttributes<HTMLDivElement> & { interactive?: boolean }) {
  return (
    <div
      className={cn(
        "rounded-lg border border-line bg-surface",
        interactive && "transition-all duration-300 ease-smooth hover:-translate-y-1 hover:border-line-strong hover:bg-surface-elevated",
        className,
      )}
      {...rest}
    >
      {children}
    </div>
  );
}

export function MetaRow({ items }: { items: Array<{ label: string; value: ReactNode }> }) {
  return (
    <dl className="grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-4">
      {items.map((item) => (
        <div key={item.label} className="border-t border-line pt-3">
          <dt className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-muted">{item.label}</dt>
          <dd className="mt-1.5 text-sm text-ink">{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}
