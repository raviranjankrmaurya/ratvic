import { useQuery } from "@tanstack/react-query";
import { Badge, PageHeader, SectionCard } from "@ratvic/ui";
import { api, dataMode } from "@ratvic/api-client";

export default function Configuration() {
  const tolerances = useQuery({ queryKey: ["tolerances"], queryFn: () => api.getTolerances() });

  const rows: Array<{ k: string; v: string }> = [
    { k: "API base URL", v: (import.meta.env.VITE_API_BASE_URL as string) ?? "http://localhost:8080" },
    { k: "Data mode", v: dataMode === "mock" ? "mock (demonstration adapter)" : "api (Spring Boot)" },
    { k: "Tolerance policy version", v: String(tolerances.data?.version ?? "—") },
    { k: "Require goods receipt", v: tolerances.data?.requireReceipt ? "yes" : "no" },
    { k: "Second approver above", v: tolerances.data ? `₹${tolerances.data.secondApproverAbove.toLocaleString("en-IN")}` : "—" },
  ];

  return (
    <div>
      <PageHeader
        eyebrow="System configuration"
        title="Runtime configuration"
        description="What this build is pointed at. Values come from the environment at build time and from the API at runtime."
        actions={<Badge tone={dataMode === "mock" ? "warning" : "success"}>{dataMode}</Badge>}
      />
      <SectionCard title="Environment" description="Read-only view of the effective configuration">
        <dl className="divide-y divide-line">
          {rows.map((row) => (
            <div key={row.k} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
              <dt className="text-[13px] text-ink-muted">{row.k}</dt>
              <dd className="font-mono text-[12px] text-ink">{row.v}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-3 border-t border-line pt-3 text-[11px] leading-relaxed text-ink-muted">
          Secrets are never rendered here. The API key for model access, the database password and the email provider key
          are read from the server environment and are not exposed by any endpoint.
        </p>
      </SectionCard>
    </div>
  );
}
