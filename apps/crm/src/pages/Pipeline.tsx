import { useQuery } from "@tanstack/react-query";
import { ErrorState, LoadingSkeleton, PageHeader, SectionCard, StatCard } from "@ratvic/ui";
import { api } from "@ratvic/api-client";

const order = ["DISCOVERY", "QUALIFICATION", "PROPOSAL", "NEGOTIATION", "WON", "LOST"];

export default function Pipeline() {
  const pipeline = useQuery({ queryKey: ["crm", "pipeline"], queryFn: () => api.pipeline() });

  if (pipeline.isLoading) return <LoadingSkeleton rows={4} label="Loading pipeline" />;
  if (pipeline.isError || !pipeline.data) return <ErrorState description="The pipeline could not be loaded." onRetry={() => pipeline.refetch()} />;

  const byStage = pipeline.data.byStage;
  const max = Math.max(...Object.values(byStage), 1);

  return (
    <div>
      <PageHeader eyebrow="Pipeline" title="Sales pipeline" description="Value by stage, computed from stored deals. Weighted value uses each deal's probability." />
      <div className="grid gap-3 sm:grid-cols-3">
        <StatCard label="Open pipeline" value={`₹${Math.round(pipeline.data.openValue).toLocaleString("en-IN")}`} detail="Excludes lost deals" />
        <StatCard label="Weighted value" value={`₹${Math.round(pipeline.data.weightedValue).toLocaleString("en-IN")}`} tone="accent" detail="Value × probability" />
        <StatCard label="Stages with value" value={Object.values(byStage).filter((v) => v > 0).length} />
      </div>

      <SectionCard title="Value by stage" description="Bar length is proportional to stage value" className="mt-6">
        <ul className="space-y-4">
          {order.map((stage) => {
            const value = byStage[stage] ?? 0;
            return (
              <li key={stage}>
                <div className="flex items-center justify-between text-[12px]">
                  <span className="text-ink-secondary">{stage}</span>
                  <span className="font-mono text-ink-muted">₹{Math.round(value).toLocaleString("en-IN")}</span>
                </div>
                <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-surface-elevated">
                  <div
                    className={stage === "WON" ? "h-full bg-success" : stage === "LOST" ? "h-full bg-error/60" : "h-full bg-accent"}
                    style={{ width: `${Math.max((value / max) * 100, value > 0 ? 2 : 0)}%` }}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      </SectionCard>
    </div>
  );
}
