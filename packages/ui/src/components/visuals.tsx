import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowRight, CheckCircle2, CircleDot, FileText, ShieldCheck, TriangleAlert } from "lucide-react";
import { cn } from "../lib/cn";
import { Badge } from "./primitives";

export type WorkflowStep = {
  id: string;
  label: string;
  short: string;
  detail: string;
  output: Array<{ label: string; value: string }>;
};

/**
 * WorkflowVisualization — the purchase-order to approval path.
 * Fully keyboard operable: steps are buttons in a labelled list.
 */
export function WorkflowVisualization({ steps, className }: { steps: WorkflowStep[]; className?: string }) {
  const [active, setActive] = useState(0);
  const reduced = useReducedMotion();
  const step = steps[active];

  return (
    <div className={cn("overflow-hidden rounded-lg border border-line bg-surface", className)}>
      <div className="flex items-center justify-between border-b border-line px-5 py-3">
        <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-ink-muted">Reconciliation pipeline</p>
        <Badge tone="accent">Product demonstration</Badge>
      </div>

      <ol className="grid grid-cols-1 divide-y divide-line md:grid-cols-6 md:divide-x md:divide-y-0">
        {steps.map((s, i) => {
          const isActive = i === active;
          const isDone = i < active;
          return (
            <li key={s.id} className="relative">
              <button
                type="button"
                onClick={() => setActive(i)}
                aria-current={isActive ? "step" : undefined}
                className={cn(
                  "group flex w-full items-start gap-2.5 px-4 py-4 text-left transition-colors md:flex-col md:gap-2 md:px-3 md:py-5",
                  isActive ? "bg-surface-elevated" : "hover:bg-surface-elevated/60",
                )}
              >
                <span
                  className={cn(
                    "mt-0.5 grid size-5 shrink-0 place-items-center rounded-full border font-mono text-[9px]",
                    isActive ? "border-accent bg-accent text-[#06110d]" : isDone ? "border-accent/50 text-accent" : "border-line-strong text-ink-muted",
                  )}
                >
                  {isDone ? <CheckCircle2 className="size-3" aria-hidden /> : i + 1}
                </span>
                <span className="min-w-0">
                  <span className={cn("block text-[13px] leading-tight", isActive ? "text-ink" : "text-ink-secondary")}>{s.short}</span>
                  <span className="mt-1 block font-mono text-[9px] uppercase tracking-[0.1em] text-ink-muted">{s.label}</span>
                </span>
                {isActive ? (
                  <motion.span
                    layoutId="wf-underline"
                    className="absolute inset-x-0 bottom-0 h-px bg-accent"
                    transition={{ duration: reduced ? 0 : 0.3 }}
                  />
                ) : null}
              </button>
            </li>
          );
        })}
      </ol>

      <div className="grid gap-6 border-t border-line p-5 md:grid-cols-[1.2fr_1fr] md:p-6">
        <AnimatePresence mode="wait">
          <motion.div
            key={step.id}
            initial={reduced ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduced ? undefined : { opacity: 0, y: -6 }}
            transition={{ duration: 0.22 }}
          >
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-accent">{step.label}</p>
            <p className="mt-2 text-sm leading-relaxed text-ink-secondary">{step.detail}</p>
          </motion.div>
        </AnimatePresence>
        <dl className="space-y-2 rounded-sm border border-line bg-bg/60 p-4 font-mono text-[11px]">
          {step.output.map((o) => (
            <div key={o.label} className="flex items-baseline justify-between gap-3">
              <dt className="uppercase tracking-[0.1em] text-ink-muted">{o.label}</dt>
              <dd className="text-right text-ink">{o.value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  );
}

type DemoRow = {
  id: string;
  po: string;
  invoice: string;
  vendor: string;
  amount: string;
  variance: string;
  status: "matched" | "exception" | "review";
};

const DEMO_ROWS: DemoRow[] = [
  { id: "1", po: "PO-24118", invoice: "INV-88213", vendor: "Meridian Components", amount: "₹4,82,400", variance: "₹0", status: "matched" },
  { id: "2", po: "PO-24119", invoice: "INV-88244", vendor: "Northline Logistics", amount: "₹1,18,900", variance: "+₹2,400", status: "exception" },
  { id: "3", po: "PO-24120", invoice: "INV-88251", vendor: "Kavach Industrial", amount: "₹9,04,000", variance: "₹0", status: "matched" },
  { id: "4", po: "PO-24121", invoice: "INV-88260", vendor: "Orbit Packaging", amount: "₹67,250", variance: "₹0", status: "review" },
  { id: "5", po: "PO-24122", invoice: "INV-88271", vendor: "Sentinel Metals", amount: "₹2,31,700", variance: "−₹900", status: "exception" },
];

const statusStyles: Record<DemoRow["status"], { label: string; className: string }> = {
  matched: { label: "Matched", className: "border-success/30 bg-success/10 text-success" },
  exception: { label: "Exception", className: "border-error/30 bg-error/10 text-error" },
  review: { label: "Needs review", className: "border-warning/30 bg-warning/10 text-warning" },
};

/**
 * DashboardPreview — an original composition of the RATVIC reconciliation
 * console. Values are demonstration data and labelled as such in the UI.
 */
export function DashboardPreview({ className }: { className?: string }) {
  const [filter, setFilter] = useState<"all" | DemoRow["status"]>("all");
  const rows = filter === "all" ? DEMO_ROWS : DEMO_ROWS.filter((r) => r.status === filter);

  return (
    <div className={cn("overflow-hidden rounded-lg border border-line bg-surface shadow-lg", className)}>
      <div className="flex items-center gap-3 border-b border-line bg-surface-elevated/60 px-4 py-2.5">
        <div className="flex gap-1.5" aria-hidden>
          <span className="size-2 rounded-full bg-line-strong" />
          <span className="size-2 rounded-full bg-line-strong" />
          <span className="size-2 rounded-full bg-line-strong" />
        </div>
        <p className="mx-auto rounded-xs border border-line bg-bg px-3 py-0.5 font-mono text-[10px] text-ink-muted">
          app.ratvic.com / reconciliation
        </p>
        <Badge tone="warning">Demo data</Badge>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-[1fr_240px]">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3">
            <div>
              <p className="text-sm font-medium text-ink">Invoice &amp; PO reconciliation</p>
              <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted">Cycle 2026-11 · 5 documents</p>
            </div>
            <div className="flex gap-1" role="group" aria-label="Filter reconciliation rows">
              {(["all", "matched", "exception", "review"] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setFilter(f)}
                  aria-pressed={filter === f}
                  className={cn(
                    "rounded-xs border px-2 py-1 font-mono text-[9px] uppercase tracking-[0.1em] transition-colors",
                    filter === f ? "border-accent/50 bg-accent/10 text-accent" : "border-line text-ink-muted hover:text-ink",
                  )}
                >
                  {f === "all" ? "All" : f === "review" ? "Review" : f}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-3 divide-x divide-line border-b border-line">
            {[
              { label: "Matched", value: "2", tone: "text-success" },
              { label: "Exceptions", value: "2", tone: "text-error" },
              { label: "Awaiting approval", value: "1", tone: "text-warning" },
            ].map((kpi) => (
              <div key={kpi.label} className="px-4 py-3">
                <p className="font-mono text-[9px] uppercase tracking-[0.12em] text-ink-muted">{kpi.label}</p>
                <p className={cn("mt-1 text-lg tabular-nums", kpi.tone)}>{kpi.value}</p>
              </div>
            ))}
          </div>

          <table className="w-full text-left">
            <caption className="sr-only">Demonstration reconciliation records</caption>
            <thead>
              <tr className="border-b border-line font-mono text-[9px] uppercase tracking-[0.1em] text-ink-muted">
                <th scope="col" className="px-4 py-2 font-normal">PO</th>
                <th scope="col" className="px-4 py-2 font-normal">Vendor</th>
                <th scope="col" className="hidden px-4 py-2 font-normal sm:table-cell">Amount</th>
                <th scope="col" className="px-4 py-2 font-normal">Variance</th>
                <th scope="col" className="px-4 py-2 font-normal">Status</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id} className="border-b border-line/60 last:border-0 hover:bg-surface-elevated/50">
                  <td className="px-4 py-2.5 font-mono text-[11px] text-ink-secondary">{row.po}</td>
                  <td className="px-4 py-2.5 text-[12px] text-ink">{row.vendor}</td>
                  <td className="hidden px-4 py-2.5 font-mono text-[11px] tabular-nums text-ink-secondary sm:table-cell">{row.amount}</td>
                  <td className={cn("px-4 py-2.5 font-mono text-[11px] tabular-nums", row.variance === "₹0" ? "text-ink-muted" : "text-warning")}>{row.variance}</td>
                  <td className="px-4 py-2.5">
                    <span className={cn("inline-flex rounded-full border px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.1em]", statusStyles[row.status].className)}>
                      {statusStyles[row.status].label}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <aside className="border-t border-line p-4 md:border-l md:border-t-0">
          <p className="flex items-center gap-1.5 font-mono text-[9px] uppercase tracking-[0.12em] text-ink-muted">
            <TriangleAlert className="size-3 text-warning" aria-hidden /> Exception detail
          </p>
          <p className="mt-3 text-[12px] leading-relaxed text-ink-secondary">
            Quantity billed on INV-88244 exceeds the PO receipt by 3 units. Unit price matches within tolerance.
          </p>
          <div className="mt-4 space-y-2 font-mono text-[10px]">
            {[
              { icon: FileText, label: "PO qty", value: "120" },
              { icon: FileText, label: "Invoice qty", value: "123" },
              { icon: CircleDot, label: "Rule", value: "QTY_TOLERANCE_0" },
            ].map((r) => (
              <div key={r.label} className="flex items-center justify-between gap-2 border-b border-line/60 pb-1.5">
                <span className="flex items-center gap-1.5 text-ink-muted">
                  <r.icon className="size-3" aria-hidden /> {r.label}
                </span>
                <span className="text-ink">{r.value}</span>
              </div>
            ))}
          </div>
          <div className="mt-4 rounded-sm border border-line bg-bg/60 p-3">
            <p className="flex items-center gap-1.5 font-mono text-[9px] uppercase tracking-[0.1em] text-accent">
              <ShieldCheck className="size-3" aria-hidden /> Human approval required
            </p>
            <p className="mt-2 text-[11px] leading-relaxed text-ink-muted">No payment release is automated. A reviewer with the approver role must sign off.</p>
          </div>
        </aside>
      </div>
    </div>
  );
}

/** Grid + glow field used behind hero and CTA blocks. */
export function GridBackdrop({ className, glow = true }: { className?: string; glow?: boolean }) {
  return (
    <div aria-hidden className={cn("pointer-events-none absolute inset-0 overflow-hidden", className)}>
      <div
        className="absolute inset-0 opacity-[0.16]"
        style={{
          backgroundImage:
            "linear-gradient(to right, var(--rv-border) 1px, transparent 1px), linear-gradient(to bottom, var(--rv-border) 1px, transparent 1px)",
          backgroundSize: "72px 72px",
          maskImage: "radial-gradient(ellipse 80% 60% at 50% 0%, black 20%, transparent 75%)",
          WebkitMaskImage: "radial-gradient(ellipse 80% 60% at 50% 0%, black 20%, transparent 75%)",
        }}
      />
      {glow ? (
        <>
          <div className="absolute -top-40 left-1/2 h-[420px] w-[820px] -translate-x-1/2 rounded-full bg-primary/25 blur-[120px]" />
          <div className="absolute -right-40 top-24 size-[380px] rounded-full bg-accent/10 blur-[110px]" />
        </>
      ) : null}
    </div>
  );
}

/** Small flow diagram used inside solution pages. */
export function FlowStrip({ nodes }: { nodes: string[] }) {
  return (
    <ol className="flex flex-wrap items-center gap-x-2 gap-y-3">
      {nodes.map((node, i) => (
        <li key={node} className="flex items-center gap-2">
          <span className="rounded-sm border border-line bg-surface px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.1em] text-ink-secondary">
            {node}
          </span>
          {i < nodes.length - 1 ? <ArrowRight className="size-3 text-ink-muted" aria-hidden /> : null}
        </li>
      ))}
    </ol>
  );
}
