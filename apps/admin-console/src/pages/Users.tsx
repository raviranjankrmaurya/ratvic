import { useQuery } from "@tanstack/react-query";
import { Badge, DataTable, PageHeader, SectionCard } from "@ratvic/ui";
import { api } from "@ratvic/api-client";

export default function Users() {
  const members = useQuery({ queryKey: ["members"], queryFn: () => api.listMembers() });

  return (
    <div>
      <PageHeader
        eyebrow="User management"
        title="Users in this organisation"
        description="Role changes and invitations are performed in the customer workspace, where the same server-side rules apply."
      />
      <SectionCard title="Members" description="Read from /api/v1/organisation/members">
        <DataTable
          caption="Organisation members"
          columns={[
            { key: "fullName", header: "Name", render: (row) => <span className="text-ink">{row.fullName}</span> },
            { key: "email", header: "Email" },
            { key: "role", header: "Role", render: (row) => <Badge tone="accent">{row.role}</Badge> },
            { key: "status", header: "Status", render: (row) => <Badge tone={row.status === "ACTIVE" ? "success" : "warning"}>{row.status}</Badge> },
          ]}
          rows={members.data}
          loading={members.isLoading}
          error={members.error}
          onRetry={() => members.refetch()}
          empty={{ title: "No members", description: "Invite members from the customer workspace." }}
        />
      </SectionCard>
    </div>
  );
}
