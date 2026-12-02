import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import {
  Badge, Button, DataTable, Field, Input, Modal, PageHeader, Select, Tabs, Textarea, useToast,
} from "@ratvic/ui";
import { api } from "@ratvic/api-client";
import type { Lead, LeadStatus } from "@ratvic/types";

const statuses: Array<LeadStatus | "ALL"> = ["ALL", "NEW", "QUALIFYING", "QUALIFIED", "DISQUALIFIED", "CONVERTED"];

export default function Leads() {
  const [filter, setFilter] = useState<LeadStatus | "ALL">("ALL");
  const [page, setPage] = useState(0);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ companyName: "", contactName: "", email: "", phone: "", source: "INBOUND", estimatedValue: "", notes: "" });
  const { push } = useToast();
  const queryClient = useQueryClient();

  const leads = useQuery({
    queryKey: ["crm", "leads", filter, page],
    queryFn: () => api.listLeads({ page, size: 10, status: filter === "ALL" ? undefined : filter }),
  });

  const create = useMutation({
    mutationFn: () => api.createLead({ ...form, estimatedValue: Number(form.estimatedValue || 0) }),
    onSuccess: (lead: Lead) => {
      void queryClient.invalidateQueries({ queryKey: ["crm", "leads"] });
      push({ tone: "success", title: "Lead created", description: `${lead.companyName} was added to the pipeline.` });
      setOpen(false);
      setForm({ companyName: "", contactName: "", email: "", phone: "", source: "INBOUND", estimatedValue: "", notes: "" });
    },
    onError: (error) => push({ tone: "error", title: "Could not create lead", description: error instanceof Error ? error.message : "Try again." }),
  });

  const move = useMutation({
    mutationFn: ({ id, status }: { id: string; status: LeadStatus }) => api.updateLeadStatus(id, status),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["crm", "leads"] });
      push({ tone: "success", title: "Lead updated" });
    },
    onError: (error) => push({ tone: "error", title: "Update failed", description: error instanceof Error ? error.message : "Try again." }),
  });

  return (
    <div>
      <PageHeader
        eyebrow="Leads"
        title="Inbound and outbound leads"
        description="Every lead carries its source and an owner. Qualification is a deliberate step, not a status that drifts."
        actions={<Button size="sm" onClick={() => setOpen(true)} icon={<Plus className="size-3.5" aria-hidden />}>New lead</Button>}
      />

      <Tabs tabs={statuses.map((s) => ({ id: s, label: s }))} value={filter} onChange={(id) => { setFilter(id as LeadStatus | "ALL"); setPage(0); }} className="mb-4" />

      <DataTable
        caption="Leads"
        columns={[
          { key: "companyName", header: "Company", render: (row) => <span className="text-ink">{row.companyName}</span> },
          { key: "contactName", header: "Contact", render: (row) => <span>{row.contactName}<span className="block text-[11px] text-ink-muted">{row.email}</span></span> },
          { key: "source", header: "Source", render: (row) => <Badge>{row.source}</Badge> },
          { key: "estimatedValue", header: "Value", align: "right", render: (row) => `₹${row.estimatedValue.toLocaleString("en-IN")}` },
          {
            key: "status",
            header: "Status",
            render: (row) => (
              <Select
                aria-label={`Status for ${row.companyName}`}
                value={row.status}
                onChange={(event) => move.mutate({ id: row.id, status: event.target.value as LeadStatus })}
                className="h-8 w-36 py-1 text-xs"
              >
                {statuses.filter((s) => s !== "ALL").map((status) => (
                  <option key={status} value={status}>{status}</option>
                ))}
              </Select>
            ),
          },
        ]}
        rows={leads.data?.items}
        loading={leads.isLoading}
        error={leads.error}
        onRetry={() => leads.refetch()}
        empty={{ title: "No leads in this view", description: "Create a lead or change the filter." }}
        page={leads.data?.page}
        totalPages={leads.data?.totalPages}
        onPageChange={setPage}
      />

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="New lead"
        description="Recorded against your organisation with you as the owner."
        footer={
          <>
            <Button variant="ghost" size="sm" onClick={() => setOpen(false)}>Cancel</Button>
            <Button size="sm" loading={create.isPending} onClick={() => create.mutate()}>Create lead</Button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Company" htmlFor="lead-company" required>
              <Input id="lead-company" value={form.companyName} onChange={(e) => setForm({ ...form, companyName: e.target.value })} />
            </Field>
            <Field label="Contact name" htmlFor="lead-contact" required>
              <Input id="lead-contact" value={form.contactName} onChange={(e) => setForm({ ...form, contactName: e.target.value })} />
            </Field>
            <Field label="Email" htmlFor="lead-email" required>
              <Input id="lead-email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </Field>
            <Field label="Phone" htmlFor="lead-phone">
              <Input id="lead-phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            </Field>
            <Field label="Source" htmlFor="lead-source" required>
              <Select id="lead-source" value={form.source} onChange={(e) => setForm({ ...form, source: e.target.value })}>
                {["INBOUND", "OUTBOUND", "REFERRAL", "EVENT", "WEBSITE"].map((source) => (
                  <option key={source} value={source}>{source}</option>
                ))}
              </Select>
            </Field>
            <Field label="Estimated value (₹)" htmlFor="lead-value">
              <Input id="lead-value" type="number" min="0" value={form.estimatedValue} onChange={(e) => setForm({ ...form, estimatedValue: e.target.value })} />
            </Field>
          </div>
          <Field label="Notes" htmlFor="lead-notes">
            <Textarea id="lead-notes" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Context from the first call…" />
          </Field>
        </div>
      </Modal>
    </div>
  );
}
