import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { Badge, Button, Checkbox, DataTable, Field, Input, Modal, PageHeader, useToast } from "@ratvic/ui";
import { api } from "@ratvic/api-client";

export default function Audience() {
  const [page, setPage] = useState(0);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ email: "", fullName: "", consent: false, tags: "" });
  const { push } = useToast();
  const queryClient = useQueryClient();

  const contacts = useQuery({ queryKey: ["crm", "audience", page], queryFn: () => api.listEmailContacts({ page, size: 12 }) });

  const upsert = useMutation({
    mutationFn: () => api.upsertEmailContact(form),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["crm", "audience"] });
      push({ tone: "success", title: "Contact saved", description: form.consent ? "Consent recorded with a timestamp." : "Saved without marketing consent." });
      setOpen(false);
      setForm({ email: "", fullName: "", consent: false, tags: "" });
    },
    onError: (error) => push({ tone: "error", title: "Could not save", description: error instanceof Error ? error.message : "Try again." }),
  });

  const unsubscribe = useMutation({
    mutationFn: (email: string) => api.unsubscribeEmail(email),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["crm", "audience"] });
      push({ tone: "success", title: "Unsubscribed", description: "The address was added to the suppression list." });
    },
    onError: (error) => push({ tone: "error", title: "Could not unsubscribe", description: error instanceof Error ? error.message : "Try again." }),
  });

  return (
    <div>
      <PageHeader
        eyebrow="Audience"
        title="Audience and consent"
        description="Consent is a dated, attributable record. Without it, a contact is never included in a campaign."
        actions={<Button size="sm" onClick={() => setOpen(true)} icon={<Plus className="size-3.5" aria-hidden />}>Add contact</Button>}
      />
      <DataTable
        caption="Email audience"
        columns={[
          { key: "email", header: "Email", render: (row) => <span className="text-ink">{row.email}<span className="block text-[11px] text-ink-muted">{row.fullName ?? "—"}</span></span> },
          { key: "consent", header: "Consent", render: (row) => <Badge tone={row.consent ? "success" : "warning"}>{row.consent ? "Given" : "None"}</Badge> },
          { key: "consentSource", header: "Source", render: (row) => row.consentSource ?? "—" },
          { key: "consentAt", header: "Consented", align: "right", render: (row) => (row.consentAt ? new Date(row.consentAt).toLocaleDateString("en-IN") : "—") },
          { key: "status", header: "Status", render: (row) => <Badge tone={row.status === "ACTIVE" ? "success" : "error"}>{row.status}</Badge> },
          {
            key: "actions",
            header: "",
            align: "right",
            render: (row) =>
              row.status === "ACTIVE" ? (
                <Button size="sm" variant="ghost" onClick={() => unsubscribe.mutate(row.email)}>Unsubscribe</Button>
              ) : null,
          },
        ]}
        rows={contacts.data?.items}
        loading={contacts.isLoading}
        error={contacts.error}
        onRetry={() => contacts.refetch()}
        empty={{ title: "No contacts in the audience", description: "Add a contact with explicit consent to build the audience." }}
        page={contacts.data?.page}
        totalPages={contacts.data?.totalPages}
        onPageChange={setPage}
      />

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Add an audience contact"
        footer={
          <>
            <Button variant="ghost" size="sm" onClick={() => setOpen(false)}>Cancel</Button>
            <Button size="sm" loading={upsert.isPending} onClick={() => upsert.mutate()}>Save contact</Button>
          </>
        }
      >
        <div className="space-y-4">
          <Field label="Email" htmlFor="aud-email" required>
            <Input id="aud-email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </Field>
          <Field label="Full name" htmlFor="aud-name">
            <Input id="aud-name" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} />
          </Field>
          <Field label="Tags" htmlFor="aud-tags" hint="Used by segments, for example: manufacturing">
            <Input id="aud-tags" value={form.tags} onChange={(e) => setForm({ ...form, tags: e.target.value })} />
          </Field>
          <Checkbox
            id="aud-consent"
            checked={form.consent}
            onChange={(e) => setForm({ ...form, consent: e.target.checked })}
            label="This person has given explicit consent to receive marketing email. Without this, campaigns will skip them."
          />
        </div>
      </Modal>
    </div>
  );
}
