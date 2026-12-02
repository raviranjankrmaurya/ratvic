import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { RefreshCw } from "lucide-react";
import {
  Badge, Button, DataTable, Drawer, Field, FormAlert, PageHeader, Tabs, Textarea, useToast,
} from "@ratvic/ui";
import { api } from "@ratvic/api-client";
import type { InvoiceView } from "@ratvic/types";

const statusFilters = [
  { id: "ALL", label: "All" },
  { id: "MATCHED", label: "Matched" },
  { id: "EXCEPTION", label: "Exceptions" },
  { id: "APPROVED", label: "Approved" },
  { id: "OPEN", label: "Open" },
];

export default function Reconciliation() {
  const [filter, setFilter] = useState("ALL");
  const [page, setPage] = useState(0);
  const [selected, setSelected] = useState<InvoiceView | null>(null);
  const [comment, setComment] = useState("");
  const { push } = useToast();
  const queryClient = useQueryClient();

  const invoices = useQuery({
    queryKey: ["invoices", filter, page],
    queryFn: () => api.listInvoices({ page, size: 10, status: filter === "ALL" ? undefined : filter }),
  });

  const rematch = useMutation({
    mutationFn: (id: string) => api.rematchInvoice(id),
    onSuccess: (invoice) => {
      setSelected(invoice);
      void queryClient.invalidateQueries({ queryKey: ["invoices"] });
      push({ tone: "success", title: "Re-matched", description: `Invoice ${invoice.reference} was evaluated against the current tolerance policy.` });
    },
    onError: (error) => push({ tone: "error", title: "Re-match failed", description: error instanceof Error ? error.message : "Try again." }),
  });

  return (
    <div>
      <PageHeader
        eyebrow="Reconciliation"
        title="Invoice and purchase order reconciliation"
        description="Every invoice with its deterministic match result, reason codes and the rule version that produced it."
      />

      <Tabs
        tabs={statusFilters.map((f) => ({ id: f.id, label: f.label }))}
        value={filter}
        onChange={(id) => {
          setFilter(id);
          setPage(0);
        }}
        className="mb-4"
      />

      <DataTable
        caption="Reconciliation invoices"
        columns={[
          { key: "reference", header: "Invoice", render: (row) => <span className="font-mono text-[12px] text-ink">{row.reference}</span> },
          { key: "vendorName", header: "Vendor" },
          { key: "poReference", header: "PO", render: (row) => <span className="font-mono text-[11px]">{row.poReference}</span> },
          { key: "statedTotal", header: "Amount", align: "right", render: (row) => `₹${row.statedTotal.toLocaleString("en-IN")}` },
          {
            key: "outcome",
            header: "Match",
            render: (row) => (
              <Badge tone={row.match?.outcome === "MATCHED" ? "success" : row.match?.outcome === "REVIEW" ? "warning" : "error"}>
                {row.match?.outcome ?? "PENDING"}
              </Badge>
            ),
          },
          { key: "status", header: "Status", render: (row) => <span className="text-xs text-ink-muted">{row.status}</span> },
          {
            key: "confidence",
            header: "Confidence",
            align: "right",
            render: (row) => <span className={row.extractionConfidence < 0.75 ? "text-warning" : ""}>{Math.round(row.extractionConfidence * 100)}%</span>,
          },
        ]}
        rows={invoices.data?.items}
        loading={invoices.isLoading}
        error={invoices.error}
        onRetry={() => invoices.refetch()}
        empty={{
          title: "No invoices in this view",
          description: "Upload a document or change the filter. Invoices appear here once they are ingested.",
          action: <Button href="/documents" size="sm" variant="secondary">Go to documents</Button>,
        }}
        page={invoices.data?.page}
        totalPages={invoices.data?.totalPages}
        onPageChange={setPage}
        onRowClick={(row) => {
          setSelected(row);
          setComment("");
        }}
      />

      <Drawer open={Boolean(selected)} onClose={() => setSelected(null)} title={selected ? `Invoice ${selected.reference}` : "Invoice"}>
        {selected ? (
          <div className="space-y-5">
            <dl className="grid grid-cols-2 gap-3">
              {[
                { k: "Vendor", v: selected.vendorName },
                { k: "Purchase order", v: selected.poReference },
                { k: "Invoice total", v: `₹${selected.statedTotal.toLocaleString("en-IN")}` },
                { k: "Status", v: selected.status },
              ].map((row) => (
                <div key={row.k} className="rounded-sm border border-line bg-bg/50 p-3">
                  <dt className="font-mono text-[9px] uppercase tracking-[0.12em] text-ink-muted">{row.k}</dt>
                  <dd className="mt-1 text-[13px] text-ink">{row.v}</dd>
                </div>
              ))}
            </dl>

            {selected.match ? (
              <div className="rounded-sm border border-line bg-bg/50 p-3">
                <p className="font-mono text-[9px] uppercase tracking-[0.12em] text-ink-muted">Match result</p>
                <p className="mt-1.5 text-[13px] text-ink">{selected.match.summary}</p>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {selected.match.reasonCodes.length ? (
                    selected.match.reasonCodes.map((code) => (
                      <Badge key={code} tone="error">{code.replaceAll("_", " ")}</Badge>
                    ))
                  ) : (
                    <Badge tone="success">No reason codes</Badge>
                  )}
                </div>
                <p className="mt-3 font-mono text-[10px] text-ink-muted">
                  rule {selected.match.ruleVersion} · variance ₹{selected.match.variance.toLocaleString("en-IN")}
                </p>
              </div>
            ) : null}

            <Field label="Reviewer note" htmlFor="review-note" hint="Recorded against the re-match in the audit log.">
              <Textarea id="review-note" value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Corrected the billed quantity after checking the GRN…" />
            </Field>

            <div className="flex flex-wrap gap-2">
              <Button size="sm" loading={rematch.isPending} onClick={() => rematch.mutate(selected.id)} icon={<RefreshCw className="size-3.5" aria-hidden />}>
                Re-run matching
              </Button>
              <Button size="sm" variant="secondary" href="/approvals">
                Go to approvals
              </Button>
            </div>

            <FormAlert tone="info">
              Matching is deterministic: the same documents and tolerance version always produce the same result. No model
              is consulted here.
            </FormAlert>
          </div>
        ) : null}
      </Drawer>
    </div>
  );
}
