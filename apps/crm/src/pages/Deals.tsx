import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { DataTable, PageHeader, Select, useToast } from "@ratvic/ui";
import { api } from "@ratvic/api-client";
import type { DealStage } from "@ratvic/types";
import { useState } from "react";

const stages: DealStage[] = ["DISCOVERY", "QUALIFICATION", "PROPOSAL", "NEGOTIATION", "WON", "LOST"];

export default function Deals() {
  const [page, setPage] = useState(0);
  const { push } = useToast();
  const queryClient = useQueryClient();
  const deals = useQuery({ queryKey: ["crm", "deals", page], queryFn: () => api.listDeals({ page, size: 10 }) });

  const move = useMutation({
    mutationFn: ({ id, stage }: { id: string; stage: DealStage }) => api.moveDeal(id, stage),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["crm", "deals"] });
      void queryClient.invalidateQueries({ queryKey: ["crm", "pipeline"] });
      push({ tone: "success", title: "Stage updated", description: "Probability recalculated from the stage." });
    },
    onError: (error) => push({ tone: "error", title: "Update failed", description: error instanceof Error ? error.message : "Try again." }),
  });

  return (
    <div>
      <PageHeader eyebrow="Deals" title="Open and closed deals" description="Stage drives probability deterministically, so the forecast is a calculation rather than an opinion." />
      <DataTable
        caption="Deals"
        columns={[
          { key: "title", header: "Deal", render: (row) => <span className="text-ink">{row.title}</span> },
          { key: "value", header: "Value", align: "right", render: (row) => `₹${row.value.toLocaleString("en-IN")}` },
          {
            key: "stage",
            header: "Stage",
            render: (row) => (
              <Select
                aria-label={`Stage for ${row.title}`}
                value={row.stage}
                onChange={(event) => move.mutate({ id: row.id, stage: event.target.value as DealStage })}
                className="h-8 w-40 py-1 text-xs"
              >
                {stages.map((stage) => (
                  <option key={stage} value={stage}>{stage}</option>
                ))}
              </Select>
            ),
          },
          { key: "probability", header: "Probability", align: "right", render: (row) => `${row.probability}%` },
          { key: "expectedClose", header: "Close", align: "right", render: (row) => row.expectedClose ?? "—" },
        ]}
        rows={deals.data?.items}
        loading={deals.isLoading}
        error={deals.error}
        onRetry={() => deals.refetch()}
        empty={{ title: "No deals", description: "Deals appear here when a lead is qualified." }}
        page={deals.data?.page}
        totalPages={deals.data?.totalPages}
        onPageChange={setPage}
      />
    </div>
  );
}
