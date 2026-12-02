import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Badge, DataTable, Field, Input, PageHeader, RoleGate } from "@ratvic/ui";
import { api } from "@ratvic/api-client";
import { useAuth } from "@/lib/auth";

export default function AuditLogs() {
  const { user } = useAuth();
  const [page, setPage] = useState(0);
  const [action, setAction] = useState("");

  const logs = useQuery({
    queryKey: ["audit", page, action],
    queryFn: () => api.listAuditLogs({ page, size: 15, action: action || undefined }),
  });

  return (
    <div>
      <PageHeader
        eyebrow="Audit"
        title="Audit log"
        description="Append-only. Rows cannot be updated or deleted by the application, and the database revokes those privileges."
      />

      <RoleGate allowed={["OWNER", "ADMIN", "APPROVER"]} role={user?.role ?? "VIEWER"}>
        <div className="mb-4 max-w-xs">
          <Field label="Filter by action" htmlFor="audit-filter" hint="For example: approval, invoice, agent">
            <Input id="audit-filter" value={action} onChange={(event) => { setAction(event.target.value); setPage(0); }} placeholder="approval" />
          </Field>
        </div>

        <DataTable
          caption="Audit log entries"
          columns={[
            { key: "at", header: "When", render: (row) => <span className="font-mono text-[11px]">{new Date(row.at).toLocaleString("en-IN")}</span> },
            { key: "action", header: "Action", render: (row) => <Badge tone="accent">{row.action}</Badge> },
            { key: "actorEmail", header: "Actor" },
            { key: "entityType", header: "Entity", render: (row) => <span className="font-mono text-[11px] text-ink-muted">{row.entityType}</span> },
            { key: "detail", header: "Detail", render: (row) => <span className="line-clamp-2 max-w-md text-xs">{row.detail}</span> },
          ]}
          rows={logs.data?.items}
          loading={logs.isLoading}
          error={logs.error}
          onRetry={() => logs.refetch()}
          empty={{ title: "No audit entries", description: "Sensitive actions will appear here as they happen." }}
          page={logs.data?.page}
          totalPages={logs.data?.totalPages}
          onPageChange={setPage}
        />
      </RoleGate>
    </div>
  );
}
