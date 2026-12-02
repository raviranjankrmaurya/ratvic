import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, X } from "lucide-react";
import {
  Badge, Button, DataTable, Field, Modal, PageHeader, RoleGate, Textarea, Tabs, useToast,
} from "@ratvic/ui";
import { api } from "@ratvic/api-client";
import type { ApprovalView } from "@ratvic/types";
import { useAuth } from "@/lib/auth";

export default function Approvals() {
  const { user } = useAuth();
  const [filter, setFilter] = useState("PENDING");
  const [page, setPage] = useState(0);
  const [target, setTarget] = useState<{ approval: ApprovalView; decision: "APPROVE" | "REJECT" } | null>(null);
  const [comment, setComment] = useState("");
  const { push } = useToast();
  const queryClient = useQueryClient();

  const approvals = useQuery({
    queryKey: ["approvals", filter, page],
    queryFn: () => api.listApprovals({ page, size: 10, status: filter === "ALL" ? undefined : filter }),
  });

  const decide = useMutation({
    mutationFn: ({ id, decision }: { id: string; decision: "APPROVE" | "REJECT" }) => api.decideApproval(id, decision, comment),
    onSuccess: (approval) => {
      void queryClient.invalidateQueries({ queryKey: ["approvals"] });
      void queryClient.invalidateQueries({ queryKey: ["analytics"] });
      push({
        tone: "success",
        title: approval.status === "APPROVED" ? "Approval recorded" : "Decision recorded",
        description: `Server-validated. Status is now ${approval.status}.`,
      });
      setTarget(null);
      setComment("");
    },
    onError: (error) =>
      push({ tone: "error", title: "Decision rejected", description: error instanceof Error ? error.message : "Try again." }),
  });

  const canApprove = user?.role === "OWNER" || user?.role === "ADMIN" || user?.role === "APPROVER";

  return (
    <div>
      <PageHeader
        eyebrow="Approvals"
        title="Human approval queue"
        description="Approvals are validated on the server with your role and the amount bands in your policy. A requester can never approve their own request."
      />

      <RoleGate allowed={["OWNER", "ADMIN", "APPROVER", "ANALYST", "VIEWER"]} role={user?.role ?? "VIEWER"}>
        <Tabs
          tabs={[
            { id: "PENDING", label: "Pending" },
            { id: "APPROVED", label: "Approved" },
            { id: "REJECTED", label: "Rejected" },
            { id: "ALL", label: "All" },
          ]}
          value={filter}
          onChange={(id) => {
            setFilter(id);
            setPage(0);
          }}
          className="mb-4"
        />

        <DataTable
          caption="Approval requests"
          columns={[
            { key: "invoiceReference", header: "Invoice", render: (row) => <span className="font-mono text-[12px] text-ink">{row.invoiceReference}</span> },
            { key: "amount", header: "Amount", align: "right", render: (row) => `₹${row.amount.toLocaleString("en-IN")}` },
            {
              key: "secondApproverRequired",
              header: "Control",
              render: (row) => (row.secondApproverRequired ? <Badge tone="warning">Second approver</Badge> : <Badge>Single approver</Badge>),
            },
            { key: "status", header: "Status", render: (row) => <Badge tone={row.status === "APPROVED" ? "success" : row.status === "REJECTED" ? "error" : "neutral"}>{row.status}</Badge> },
            {
              key: "actions",
              header: "Decision",
              align: "right",
              render: (row) =>
                row.status === "PENDING" ? (
                  <span className="flex justify-end gap-1.5">
                    <Button size="sm" variant="secondary" disabled={!canApprove} onClick={() => setTarget({ approval: row, decision: "REJECT" })}>
                      <X className="size-3.5" aria-hidden /> Reject
                    </Button>
                    <Button size="sm" disabled={!canApprove} onClick={() => setTarget({ approval: row, decision: "APPROVE" })}>
                      <Check className="size-3.5" aria-hidden /> Approve
                    </Button>
                  </span>
                ) : (
                  <span className="text-xs text-ink-muted">{row.decidedAt ? new Date(row.decidedAt).toLocaleDateString("en-IN") : "—"}</span>
                ),
            },
          ]}
          rows={approvals.data?.items}
          loading={approvals.isLoading}
          error={approvals.error}
          onRetry={() => approvals.refetch()}
          empty={{ title: "Nothing in this queue", description: "Approvals appear here once a match is accepted by the engine." }}
          page={approvals.data?.page}
          totalPages={approvals.data?.totalPages}
          onPageChange={setPage}
        />

        {!canApprove ? (
          <p className="mt-3 text-xs text-ink-muted">
            Your role ({user?.role}) can view this queue but not decide it. The API enforces the same rule, so a manual
            request would also be rejected.
          </p>
        ) : null}
      </RoleGate>

      <Modal
        open={Boolean(target)}
        onClose={() => setTarget(null)}
        title={target?.decision === "APPROVE" ? "Approve this invoice match" : "Reject this invoice match"}
        description={target ? `${target.approval.invoiceReference} · ₹${target.approval.amount.toLocaleString("en-IN")}` : undefined}
        footer={
          <>
            <Button variant="ghost" size="sm" onClick={() => setTarget(null)}>
              Cancel
            </Button>
            <Button
              size="sm"
              variant={target?.decision === "REJECT" ? "danger" : "primary"}
              loading={decide.isPending}
              onClick={() => target && decide.mutate({ id: target.approval.id, decision: target.decision })}
            >
              {target?.decision === "APPROVE" ? "Record approval" : "Record rejection"}
            </Button>
          </>
        }
      >
        <Field label="Comment" htmlFor="decision-comment" hint="Stored with your user id, the timestamp and the rule version.">
          <Textarea id="decision-comment" value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Checked against the goods receipt; variance explained by the revised freight rate." />
        </Field>
        <p className="mt-3 text-xs leading-relaxed text-ink-muted">
          Approving does not release a payment. It records that the reconciliation is accepted for your finance process.
        </p>
      </Modal>
    </div>
  );
}
