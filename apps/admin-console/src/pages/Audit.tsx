import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Badge, DataTable, PageHeader, SectionCard } from "@ratvic/ui";
import { api } from "@ratvic/api-client";

export default function Audit() {
  const [page, setPage] = useState(0);
  const logs = useQuery({ queryKey: ["audit", page], queryFn: () => api.listAuditLogs({ page, size: 20 }) });

  return (
    <div>
      <PageHeader
        eyebrow="Audit & security"
        title="Security posture and audit trail"
        description="What is enforced, and where the evidence lives."
      />
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {[
          { title: "Tenant isolation", body: "Organisation-scoped repositories plus PostgreSQL row-level security, proven by an automated test suite." },
          { title: "RBAC", body: "Five roles, checked on the server for every write. A client cannot elevate itself by hiding a button." },
          { title: "Audit trail", body: "Append-only table; UPDATE and DELETE are revoked. Entries are written in a separate transaction." },
          { title: "Secrets", body: "Server-side only, injected from the environment. Nothing secret is compiled into a front-end bundle." },
          { title: "Rate limiting", body: "Per-address request limiting in front of authentication, with Redis-backed limits for multi-instance deployments." },
          { title: "Agent controls", body: "Tool allowlists, confidence floors, named owners and disable at agent, organisation and platform level." },
        ].map((item) => (
          <SectionCard key={item.title} title={item.title}>
            <p className="text-xs leading-relaxed text-ink-secondary">{item.body}</p>
          </SectionCard>
        ))}
      </div>

      <div className="mt-6">
        <DataTable
          caption="Audit trail"
          columns={[
            { key: "at", header: "When", render: (row) => <span className="font-mono text-[11px]">{new Date(row.at).toLocaleString("en-IN")}</span> },
            { key: "action", header: "Action", render: (row) => <Badge tone="accent">{row.action}</Badge> },
            { key: "actorEmail", header: "Actor" },
            { key: "entityType", header: "Entity" },
          ]}
          rows={logs.data?.items}
          loading={logs.isLoading}
          error={logs.error}
          onRetry={() => logs.refetch()}
          empty={{ title: "No audit entries", description: "Sensitive operations will be recorded here." }}
          page={logs.data?.page}
          totalPages={logs.data?.totalPages}
          onPageChange={setPage}
        />
      </div>
    </div>
  );
}
