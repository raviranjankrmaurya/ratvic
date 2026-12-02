import { useQuery } from "@tanstack/react-query";
import { ErrorState, LoadingSkeleton, PageHeader, SectionCard, StatCard, Badge } from "@ratvic/ui";
import { api } from "@ratvic/api-client";

export default function Analytics() {
  const summary = useQuery({ queryKey: ["analytics", "summary"], queryFn: () => api.analyticsSummary() });

  if (summary.isLoading) return <LoadingSkeleton rows={4} label="Loading analytics" />;
  if (summary.isError || !summary.data) return <ErrorState description="Analytics could not be loaded." onRetry={() => summary.refetch()} />;

  const statuses = Object.entries(summary.data.invoicesByStatus);
  const total = statuses.reduce((sum, [, value]) => sum + value, 0) || 1;

  return (
    <div>
      <PageHeader
        eyebrow="Analytics"
        title="Operational analytics"
        description="Computed from stored records for your organisation. No seeded dashboard data."
        actions={<Badge tone="accent">Updated {new Date(summary.data.generatedAt).toLocaleTimeString("en-IN")}</Badge>}
      />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Documents in cycle" value={total} detail="All statuses" />
        <StatCard label="Open exceptions" value={summary.data.openExceptions} tone="error" />
        <StatCard label="Pending approvals" value={summary.data.pendingApprovals} tone="warning" />
        <StatCard label="Audit events" value={summary.data.auditEvents} />
      </div>

      <SectionCard title="Invoices by status" description="Share of the current document set" className="mt-6">
        <ul className="space-y-3">
          {statuses.map(([status, count]) => {
            const pct = Math.round((count / total) * 100);
            return (
              <li key={status}>
                <div className="flex items-center justify-between text-[12px]">
                  <span className="text-ink-secondary">{status}</span>
                  <span className="font-mono text-ink-muted">
                    {count} · {pct}%
                  </span>
                </div>
                <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-surface-elevated">
                  <div
                    className={status === "EXCEPTION" ? "h-full bg-error" : status === "APPROVED" ? "h-full bg-success" : "h-full bg-accent"}
                    style={{ width: `${Math.max(pct, count > 0 ? 3 : 0)}%` }}
                  />
                </div>
              </li>
            );
          })}
        </ul>
        <p className="mt-4 border-t border-line pt-3 text-[11px] text-ink-muted">{summary.data.note}</p>
      </SectionCard>
    </div>
  );
}
