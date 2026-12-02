import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { DataTable, PageHeader, Select, useToast } from "@ratvic/ui";
import { api } from "@ratvic/api-client";

export default function Proposals() {
  const { push } = useToast();
  const queryClient = useQueryClient();
  const proposals = useQuery({ queryKey: ["crm", "proposals"], queryFn: () => api.listProposals() });

  const setStatus = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) => api.setProposalStatus(id, status),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["crm", "proposals"] });
      push({ tone: "success", title: "Proposal updated" });
    },
    onError: (error) => push({ tone: "error", title: "Update failed", description: error instanceof Error ? error.message : "Try again." }),
  });

  return (
    <div>
      <PageHeader eyebrow="Proposals" title="Proposals and outcomes" description="Draft, send, accept or decline — with the date each transition happened." />
      <DataTable
        caption="Proposals"
        columns={[
          { key: "title", header: "Proposal", render: (row) => <span className="text-ink">{row.title}</span> },
          { key: "amount", header: "Amount", align: "right", render: (row) => `₹${row.amount.toLocaleString("en-IN")}` },
          {
            key: "status",
            header: "Status",
            render: (row) => (
              <Select
                aria-label={`Status for ${row.title}`}
                value={row.status}
                onChange={(event) => setStatus.mutate({ id: row.id, status: event.target.value })}
                className="h-8 w-32 py-1 text-xs"
              >
                {["DRAFT", "SENT", "ACCEPTED", "DECLINED", "EXPIRED"].map((status) => (
                  <option key={status} value={status}>{status}</option>
                ))}
              </Select>
            ),
          },
          { key: "sentAt", header: "Sent", align: "right", render: (row) => (row.sentAt ? new Date(row.sentAt).toLocaleDateString("en-IN") : "—") },
          { key: "decidedAt", header: "Decided", align: "right", render: (row) => (row.decidedAt ? new Date(row.decidedAt).toLocaleDateString("en-IN") : "—") },
        ]}
        rows={proposals.data}
        loading={proposals.isLoading}
        error={proposals.error}
        onRetry={() => proposals.refetch()}
        empty={{ title: "No proposals", description: "Create a proposal from a deal to track its outcome." }}
      />
    </div>
  );
}
