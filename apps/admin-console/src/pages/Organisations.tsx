import { useQuery } from "@tanstack/react-query";
import { Badge, DataTable, ErrorState, LoadingSkeleton, PageHeader } from "@ratvic/ui";
import { adminApi } from "@/lib/admin-api";

export default function Organisations() {
  const organisations = useQuery({ queryKey: ["admin", "organisations"], queryFn: adminApi.organisations });

  return (
    <div>
      <PageHeader
        eyebrow="Organisation management"
        title="Organisations"
        description="Every tenant on the platform with its plan, status and member count. Reads cross organisation boundaries, which is why this endpoint requires the OWNER role."
      />
      {organisations.isError ? (
        <ErrorState description="Organisations could not be loaded." onRetry={() => organisations.refetch()} />
      ) : organisations.isLoading ? (
        <LoadingSkeleton rows={4} label="Loading organisations" />
      ) : (
        <DataTable
          caption="Platform organisations"
          columns={[
            { key: "name", header: "Organisation", render: (row) => <span className="text-ink">{row.name}</span> },
            { key: "slug", header: "Slug", render: (row) => <span className="font-mono text-[11px]">{row.slug}</span> },
            { key: "planCode", header: "Plan", render: (row) => <Badge>{row.planCode}</Badge> },
            { key: "members", header: "Members", align: "right" },
            { key: "status", header: "Status", render: (row) => <Badge tone={row.status === "ACTIVE" ? "success" : "warning"}>{row.status}</Badge> },
          ]}
          rows={organisations.data?.items}
          empty={{ title: "No organisations", description: "Organisations appear here when an account registers." }}
        />
      )}
    </div>
  );
}
