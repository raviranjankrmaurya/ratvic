import { useQuery } from "@tanstack/react-query";
import { ErrorState, LoadingSkeleton, PageHeader, SectionCard, StatCard, Badge } from "@ratvic/ui";
import { adminApi } from "@/lib/admin-api";

export default function Overview() {
  const overview = useQuery({ queryKey: ["admin", "overview"], queryFn: adminApi.overview });
  const enquiries = useQuery({ queryKey: ["admin", "enquiries"], queryFn: adminApi.enquiries });

  return (
    <div>
      <PageHeader
        eyebrow="Console"
        title="Platform overview"
        description="Counts read directly from the platform database. Nothing on this screen is a placeholder."
      />
      {overview.isLoading ? (
        <LoadingSkeleton rows={2} label="Loading overview" />
      ) : overview.isError ? (
        <ErrorState description="The overview could not be loaded. The console requires the OWNER role." onRetry={() => overview.refetch()} />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard label="Organisations" value={overview.data?.organisations ?? 0} />
          <StatCard label="Audit events" value={overview.data?.auditEvents ?? 0} />
          <StatCard label="Website enquiries" value={overview.data?.openEnquiries ?? 0} tone="warning" />
          <StatCard label="Generated" value={overview.data ? new Date(overview.data.generatedAt).toLocaleTimeString("en-IN") : "—"} detail="Server clock" />
        </div>
      )}

      <SectionCard title="Latest website enquiries" description="Submitted through ratvic.com contact and consultation forms" className="mt-6">
        {enquiries.isLoading ? (
          <LoadingSkeleton rows={3} label="Loading enquiries" />
        ) : enquiries.data?.items.length ? (
          <ul className="divide-y divide-line">
            {enquiries.data.items.map((item) => (
              <li key={item.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                <div>
                  <p className="text-[13px] text-ink">{item.name} · {item.company}</p>
                  <p className="text-[11px] text-ink-muted">{item.email} · {item.interest || "—"}</p>
                </div>
                <Badge tone={item.kind === "CONSULTATION" ? "accent" : "neutral"}>{item.kind}</Badge>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-xs text-ink-muted">No enquiries recorded yet.</p>
        )}
      </SectionCard>
    </div>
  );
}
