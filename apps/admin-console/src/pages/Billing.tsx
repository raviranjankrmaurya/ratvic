import { useQuery } from "@tanstack/react-query";
import { PageHeader, SectionCard, StatCard } from "@ratvic/ui";
import { api } from "@ratvic/api-client";

export default function Billing() {
  const organisation = useQuery({ queryKey: ["organisation"], queryFn: () => api.getOrganisation() });
  const members = useQuery({ queryKey: ["members"], queryFn: () => api.listMembers() });

  return (
    <div>
      <PageHeader
        eyebrow="Billing"
        title="Plan and usage"
        description="Plan data comes from the organisation record. Invoicing and payment collection are handled by finance outside this platform."
      />
      <div className="grid gap-3 sm:grid-cols-3">
        <StatCard label="Plan" value={organisation.data?.planCode ?? "—"} detail="Assigned to this organisation" />
        <StatCard label="Seats used" value={members.data?.length ?? 0} detail="Active and invited members" />
        <StatCard label="Billing status" value={organisation.data?.status ?? "—"} tone="success" />
      </div>
      <SectionCard title="Not automated by design" description="Payment collection" className="mt-6">
        <p className="text-xs leading-relaxed text-ink-secondary">
          The platform does not take payments, store card details or generate invoices. Those run through your finance
          system, so there is nothing here to reconcile twice.
        </p>
      </SectionCard>
    </div>
  );
}
