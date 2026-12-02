import { useQuery } from "@tanstack/react-query";
import { Badge, DataTable, PageHeader, LoadingSkeleton } from "@ratvic/ui";
import { adminApi } from "@/lib/admin-api";

export default function Support() {
  const enquiries = useQuery({ queryKey: ["admin", "enquiries"], queryFn: adminApi.enquiries });

  return (
    <div>
      <PageHeader
        eyebrow="Support"
        title="Inbound requests"
        description="Website enquiries and consultation requests, stored by the public API with a consent record."
      />
      {enquiries.isLoading ? (
        <LoadingSkeleton rows={4} label="Loading requests" />
      ) : (
        <DataTable
          caption="Inbound website requests"
          columns={[
            { key: "createdAt", header: "Received", render: (row) => new Date(row.createdAt).toLocaleDateString("en-IN") },
            { key: "kind", header: "Type", render: (row) => <Badge tone={row.kind === "CONSULTATION" ? "accent" : "neutral"}>{row.kind}</Badge> },
            { key: "name", header: "Contact", render: (row) => <span className="text-ink">{row.name}</span> },
            { key: "company", header: "Company" },
            { key: "interest", header: "Interest" },
            { key: "status", header: "Status", render: (row) => <Badge>{row.status}</Badge> },
          ]}
          rows={enquiries.data?.items}
          empty={{ title: "No requests", description: "Enquiries submitted on ratvic.com appear here." }}
        />
      )}
    </div>
  );
}
