import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { ArrowRight, TriangleAlert } from "lucide-react";
import { Button, DataTable, PageHeader, SectionCard, StatCard, Badge, LoadingSkeleton, ErrorState } from "@ratvic/ui";
import { api } from "@ratvic/api-client";
import { useAuth } from "@/lib/auth";

export default function Overview() {
  const { user } = useAuth();
  const summary = useQuery({ queryKey: ["analytics", "summary"], queryFn: () => api.analyticsSummary() });
  const exceptions = useQuery({
    queryKey: ["exceptions", "open", 0],
    queryFn: () => api.listExceptions({ page: 0, size: 5, status: "OPEN" }),
  });
  const audit = useQuery({ queryKey: ["audit", "recent"], queryFn: () => api.listAuditLogs({ page: 0, size: 5 }) });

  return (
    <div>
      <PageHeader
        eyebrow="Overview"
        title={`Good to see you, ${user?.fullName.split(" ")[0] ?? "there"}`}
        description="The state of reconciliation for your organisation, computed from stored records."
        actions={
          <Button href="/reconciliation" size="sm">
            Open reconciliation <ArrowRight className="size-3.5" aria-hidden />
          </Button>
        }
      />

      {summary.isLoading ? (
        <LoadingSkeleton rows={2} label="Loading summary" />
      ) : summary.isError ? (
        <ErrorState description="The summary could not be loaded." onRetry={() => summary.refetch()} />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard label="Matched invoices" value={summary.data?.invoicesByStatus.MATCHED ?? 0} tone="success" detail="Within tolerance, awaiting or past approval" />
          <StatCard label="Exceptions" value={summary.data?.openExceptions ?? 0} tone="error" detail="Open items needing a person" />
          <StatCard label="Pending approvals" value={summary.data?.pendingApprovals ?? 0} tone="warning" detail="Server-validated, role-based" />
          <StatCard label="Audit events" value={summary.data?.auditEvents ?? 0} detail="Every sensitive action is recorded" />
        </div>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <SectionCard
          title="Open exceptions"
          description="Oldest first — this is the queue that costs money if it waits."
          actions={
            <Link to="/reconciliation" className="inline-flex items-center gap-1 text-xs text-accent hover:underline">
              View all <ArrowRight className="size-3" aria-hidden />
            </Link>
          }
        >
          <DataTable
            caption="Open reconciliation exceptions"
            columns={[
              { key: "invoiceReference", header: "Invoice", render: (row) => <span className="font-mono text-[12px] text-ink">{row.invoiceReference}</span> },
              { key: "reasonCode", header: "Reason", render: (row) => <Badge tone="error">{row.reasonCode.replaceAll("_", " ")}</Badge> },
              { key: "amountAtRisk", header: "At risk", align: "right", render: (row) => `₹${row.amountAtRisk.toLocaleString("en-IN")}` },
            ]}
            rows={exceptions.data?.items}
            loading={exceptions.isLoading}
            error={exceptions.error}
            onRetry={() => exceptions.refetch()}
            empty={{ title: "No open exceptions", description: "Every document in this cycle matched within tolerance." }}
          />
        </SectionCard>

        <SectionCard title="Recent activity" description="Append-only audit trail">
          {audit.isLoading ? (
            <LoadingSkeleton rows={4} label="Loading activity" />
          ) : (
            <ul className="space-y-3">
              {(audit.data?.items ?? []).map((entry) => (
                <li key={entry.id} className="border-b border-line/60 pb-2.5 last:border-0">
                  <p className="font-mono text-[11px] text-accent">{entry.action}</p>
                  <p className="mt-0.5 truncate text-xs text-ink-secondary">{entry.actorEmail}</p>
                  <p className="font-mono text-[10px] text-ink-muted">{new Date(entry.at).toLocaleString("en-IN")}</p>
                </li>
              ))}
              {!audit.data?.items.length ? <li className="text-xs text-ink-muted">No activity recorded yet.</li> : null}
            </ul>
          )}
        </SectionCard>
      </div>

      <div className="mt-6 flex items-start gap-3 rounded-lg border border-line bg-surface/40 p-4">
        <TriangleAlert className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden />
        <p className="text-xs leading-relaxed text-ink-secondary">
          RATVIC never releases a payment. Approving an invoice records that the match is accepted; the payment itself
          stays in your finance system under your existing controls.
        </p>
      </div>
    </div>
  );
}
