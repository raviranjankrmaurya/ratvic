import { useQuery } from "@tanstack/react-query";
import { ErrorState, LoadingSkeleton, PageHeader, SectionCard, StatCard } from "@ratvic/ui";
import { api } from "@ratvic/api-client";

export default function Reports() {
  const pipeline = useQuery({ queryKey: ["crm", "pipeline"], queryFn: () => api.pipeline() });
  const leads = useQuery({ queryKey: ["crm", "leads", "all", 0], queryFn: () => api.listLeads({ page: 0, size: 100 }) });
  const audience = useQuery({ queryKey: ["crm", "audience", 0], queryFn: () => api.listEmailContacts({ page: 0, size: 100 }) });

  if (pipeline.isLoading || leads.isLoading) return <LoadingSkeleton rows={4} label="Loading reports" />;
  if (pipeline.isError || !pipeline.data) return <ErrorState description="Reports could not be loaded." onRetry={() => pipeline.refetch()} />;

  const leadItems = leads.data?.items ?? [];
  const byStatus = leadItems.reduce<Record<string, number>>((acc, lead) => {
    acc[lead.status] = (acc[lead.status] ?? 0) + 1;
    return acc;
  }, {});
  const audienceItems = audience.data?.items ?? [];
  const consentRate = audienceItems.length ? Math.round((audienceItems.filter((c) => c.consent && c.status === "ACTIVE").length / audienceItems.length) * 100) : 0;

  return (
    <div>
      <PageHeader eyebrow="Reports" title="Commercial reporting" description="Computed from stored records. No figure here is entered by hand." />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Leads" value={leadItems.length} />
        <StatCard label="Qualified" value={byStatus.QUALIFIED ?? 0} tone="accent" />
        <StatCard label="Open pipeline" value={`₹${Math.round(pipeline.data.openValue).toLocaleString("en-IN")}`} />
        <StatCard label="Audience consent rate" value={`${consentRate}%`} tone={consentRate > 70 ? "success" : "warning"} />
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <SectionCard title="Leads by status" description="From the lead table">
          <ul className="space-y-2.5">
            {Object.entries(byStatus).map(([status, count]) => (
              <li key={status} className="flex items-center justify-between text-[13px]">
                <span className="text-ink-secondary">{status}</span>
                <span className="font-mono text-ink">{count}</span>
              </li>
            ))}
            {!Object.keys(byStatus).length ? <li className="text-xs text-ink-muted">No leads recorded.</li> : null}
          </ul>
        </SectionCard>
        <SectionCard title="Pipeline by stage" description="Value in INR">
          <ul className="space-y-2.5">
            {Object.entries(pipeline.data.byStage).map(([stage, value]) => (
              <li key={stage} className="flex items-center justify-between text-[13px]">
                <span className="text-ink-secondary">{stage}</span>
                <span className="font-mono text-ink">₹{Math.round(value).toLocaleString("en-IN")}</span>
              </li>
            ))}
          </ul>
        </SectionCard>
      </div>
    </div>
  );
}
