import type { ReactNode } from "react";
import { useState } from "react";
import { NavLink, Outlet, Link } from "react-router-dom";
import { ChevronLeft, ChevronRight, Menu, ShieldAlert, X } from "lucide-react";
import { cn } from "../lib/cn";
import { Badge, Button, Card, Container } from "./primitives";
import { EmptyState, ErrorState, LoadingSkeleton } from "./feedback";
import { Wordmark } from "./navigation";

/* ------------------------------------------------------------- app shell */

export type AppNavItem = { label: string; to: string; end?: boolean; icon?: ReactNode; badge?: number };
export type AppNavSection = { title: string; items: AppNavItem[] };

export function AppShell({
  product,
  sections,
  user,
  mode,
  onSignOut,
  headerActions,
}: {
  product: string;
  sections: AppNavSection[];
  user: { name: string; email: string; role: string; organisation: string };
  mode: "api" | "mock";
  onSignOut: () => void;
  headerActions?: ReactNode;
}) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="flex min-h-dvh bg-bg">
      <a href="#app-main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-50 focus:rounded-sm focus:bg-accent focus:px-3 focus:py-2 focus:text-sm focus:text-[#06110d]">
        Skip to content
      </a>

      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 flex w-[264px] flex-col border-r border-line bg-surface/60 backdrop-blur-xl transition-transform lg:static lg:translate-x-0",
          mobileOpen ? "translate-x-0" : "-translate-x-full",
        )}
        aria-label="Primary navigation"
      >
        <div className="flex h-16 items-center justify-between border-b border-line px-4">
          <Link to="/" className="flex items-center gap-2">
            <Wordmark compact />
            <span className="text-[13px] font-medium tracking-[0.08em] text-ink">{product}</span>
          </Link>
          <button type="button" className="rounded-sm p-1 text-ink-muted lg:hidden" onClick={() => setMobileOpen(false)} aria-label="Close navigation">
            <X className="size-4" aria-hidden />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4">
          {sections.map((section) => (
            <div key={section.title} className="mb-6">
              <p className="px-2 pb-2 font-mono text-[9px] uppercase tracking-[0.16em] text-ink-muted">{section.title}</p>
              <ul className="space-y-0.5">
                {section.items.map((item) => (
                  <li key={item.to}>
                    <NavLink
                      to={item.to}
                      end={item.end}
                      onClick={() => setMobileOpen(false)}
                      className={({ isActive }) =>
                        cn(
                          "flex items-center gap-2.5 rounded-sm px-2.5 py-2 text-[13px] transition-colors",
                          isActive ? "bg-accent/10 text-accent" : "text-ink-secondary hover:bg-surface-elevated hover:text-ink",
                        )
                      }
                    >
                      {item.icon ? <span className="grid size-4 place-items-center">{item.icon}</span> : <span className="size-1.5 rounded-full bg-line-strong" />}
                      <span className="flex-1">{item.label}</span>
                      {typeof item.badge === "number" && item.badge > 0 ? (
                        <span className="rounded-full bg-surface-elevated px-1.5 font-mono text-[9px] text-ink">{item.badge}</span>
                      ) : null}
                    </NavLink>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>

        <div className="border-t border-line p-3">
          <div className="rounded-sm bg-bg/60 p-3">
            <p className="truncate text-[13px] text-ink">{user.name}</p>
            <p className="truncate text-[11px] text-ink-muted">{user.email}</p>
            <div className="mt-2 flex items-center justify-between gap-2">
              <Badge tone="accent">{user.role}</Badge>
              <button type="button" onClick={onSignOut} className="text-[11px] text-ink-muted hover:text-ink">
                Sign out
              </button>
            </div>
          </div>
          <p className="mt-2 truncate px-1 font-mono text-[9px] uppercase tracking-[0.1em] text-ink-muted">{user.organisation}</p>
        </div>
      </aside>

      {mobileOpen ? <div className="fixed inset-0 z-30 bg-bg/70 lg:hidden" onClick={() => setMobileOpen(false)} aria-hidden /> : null}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-line bg-bg/85 px-4 backdrop-blur-xl md:px-6">
          <div className="flex items-center gap-3">
            <button type="button" className="rounded-sm border border-line p-1.5 text-ink-muted lg:hidden" onClick={() => setMobileOpen(true)} aria-label="Open navigation">
              <Menu className="size-4" aria-hidden />
            </button>
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-ink-muted">{product}</p>
          </div>
          <div className="flex items-center gap-3">
            {headerActions}
            {mode === "mock" ? (
              <span title="VITE_DATA_MODE=mock — in-memory demonstration data, not the API">
                <Badge tone="warning">Demo data</Badge>
              </span>
            ) : (
              <Badge tone="success">Live API</Badge>
            )}
          </div>
        </header>
        <main id="app-main" className="flex-1 px-4 py-6 md:px-6 md:py-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------- page header */

export function PageHeader({
  title,
  description,
  actions,
  eyebrow,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
  eyebrow?: string;
}) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        {eyebrow ? <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-accent">{eyebrow}</p> : null}
        <h1 className="mt-1 text-2xl font-medium tracking-[-0.02em] text-ink">{title}</h1>
        {description ? <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-ink-secondary">{description}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}

export function StatCard({
  label,
  value,
  detail,
  tone = "neutral",
}: {
  label: string;
  value: string | number;
  detail?: string;
  tone?: "neutral" | "accent" | "warning" | "error" | "success";
}) {
  const tones = {
    neutral: "text-ink",
    accent: "text-accent",
    warning: "text-warning",
    error: "text-error",
    success: "text-success",
  } as const;
  return (
    <Card className="p-4">
      <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-ink-muted">{label}</p>
      <p className={cn("mt-2 text-2xl tabular-nums tracking-[-0.02em]", tones[tone])}>{value}</p>
      {detail ? <p className="mt-1 text-[11px] leading-relaxed text-ink-muted">{detail}</p> : null}
    </Card>
  );
}

/* ------------------------------------------------------------ data table */

export type Column<T> = {
  key: string;
  header: string;
  render?: (row: T) => ReactNode;
  className?: string;
  align?: "left" | "right";
};

export function DataTable<T extends { id: string }>({
  columns,
  rows,
  loading,
  error,
  onRetry,
  empty,
  caption,
  page,
  totalPages,
  onPageChange,
  onRowClick,
}: {
  columns: Column<T>[];
  rows: T[] | undefined;
  loading?: boolean;
  error?: unknown;
  onRetry?: () => void;
  empty?: { title: string; description: string; action?: ReactNode };
  caption: string;
  page?: number;
  totalPages?: number;
  onPageChange?: (page: number) => void;
  onRowClick?: (row: T) => void;
}) {
  if (loading) return <LoadingSkeleton rows={6} label="Loading records" />;
  if (error) {
    return (
      <ErrorState
        description={error instanceof Error ? error.message : "The records could not be loaded."}
        onRetry={onRetry}
      />
    );
  }
  if (!rows || rows.length === 0) {
    return <EmptyState title={empty?.title ?? "Nothing here yet"} description={empty?.description ?? "Records will appear once they exist."} action={empty?.action} />;
  }

  return (
    <div>
      <div className="overflow-x-auto rounded-lg border border-line">
        <table className="w-full min-w-[720px] border-collapse text-left">
          <caption className="sr-only">{caption}</caption>
          <thead>
            <tr className="border-b border-line bg-surface/60">
              {columns.map((column) => (
                <th
                  key={column.key}
                  scope="col"
                  className={cn(
                    "whitespace-nowrap px-3 py-2.5 font-mono text-[9px] font-normal uppercase tracking-[0.12em] text-ink-muted",
                    column.align === "right" && "text-right",
                    column.className,
                  )}
                >
                  {column.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr
                key={row.id}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
                className={cn("border-b border-line/60 last:border-0", onRowClick && "cursor-pointer hover:bg-surface-elevated/60")}
              >
                {columns.map((column) => (
                  <td
                    key={column.key}
                    className={cn("px-3 py-2.5 text-[13px] text-ink-secondary", column.align === "right" && "text-right tabular-nums", column.className)}
                  >
                    {column.render ? column.render(row) : String((row as Record<string, unknown>)[column.key] ?? "—")}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {typeof page === "number" && typeof totalPages === "number" && totalPages > 1 ? (
        <div className="mt-3 flex items-center justify-between">
          <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted">
            Page {page + 1} of {totalPages}
          </p>
          <div className="flex gap-2">
            <Button variant="secondary" size="sm" disabled={page === 0} onClick={() => onPageChange?.(page - 1)}>
              <ChevronLeft className="size-3.5" aria-hidden /> Previous
            </Button>
            <Button variant="secondary" size="sm" disabled={page >= totalPages - 1} onClick={() => onPageChange?.(page + 1)}>
              Next <ChevronRight className="size-3.5" aria-hidden />
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

/* ------------------------------------------------------------ role gate */

export function RoleGate({
  allowed,
  role,
  children,
}: {
  allowed: string[];
  role: string;
  children: ReactNode;
}) {
  if (allowed.includes(role)) return <>{children}</>;
  return (
    <div className="flex items-start gap-3 rounded-lg border border-warning/30 bg-warning/5 p-4">
      <ShieldAlert className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden />
      <div>
        <p className="text-[13px] text-ink">You do not have permission to view this section</p>
        <p className="mt-1 text-xs leading-relaxed text-ink-secondary">
          Your role is <span className="font-mono text-ink">{role}</span>. This section requires one of:{" "}
          <span className="font-mono text-ink">{allowed.join(", ")}</span>. Ask an administrator to change your role.
        </p>
      </div>
    </div>
  );
}

/* ------------------------------------------------------- query boundary */

export function SectionCard({
  title,
  description,
  actions,
  children,
  className,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("rounded-lg border border-line bg-surface/40", className)}>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3">
        <div>
          <h2 className="text-[14px] font-medium text-ink">{title}</h2>
          {description ? <p className="mt-0.5 text-xs text-ink-muted">{description}</p> : null}
        </div>
        {actions}
      </div>
      <div className="p-4">{children}</div>
    </section>
  );
}

export function AppPage({ children }: { children: ReactNode }) {
  return <Container className="max-w-none px-0">{children}</Container>;
}
