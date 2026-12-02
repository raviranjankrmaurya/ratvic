import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { Badge, Button, Checkbox, DataTable, Field, Input, Modal, PageHeader, useToast } from "@ratvic/ui";
import { api } from "@ratvic/api-client";

export default function Contacts() {
  const [page, setPage] = useState(0);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ fullName: "", email: "", phone: "", role: "", consentMarketing: false });
  const { push } = useToast();
  const queryClient = useQueryClient();

  const contacts = useQuery({ queryKey: ["crm", "contacts", page], queryFn: () => api.listContacts({ page, size: 10 }) });

  const create = useMutation({
    mutationFn: () => api.createContact(form),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["crm", "contacts"] });
      push({ tone: "success", title: "Contact created" });
      setOpen(false);
      setForm({ fullName: "", email: "", phone: "", role: "", consentMarketing: false });
    },
    onError: (error) => push({ tone: "error", title: "Could not create contact", description: error instanceof Error ? error.message : "Try again." }),
  });

  return (
    <div>
      <PageHeader
        eyebrow="Contacts"
        title="People"
        description="Marketing consent is recorded per contact with a date and source. Campaigns never send without it."
        actions={<Button size="sm" onClick={() => setOpen(true)} icon={<Plus className="size-3.5" aria-hidden />}>New contact</Button>}
      />
      <DataTable
        caption="Contacts"
        columns={[
          { key: "fullName", header: "Name", render: (row) => <span className="text-ink">{row.fullName}</span> },
          { key: "email", header: "Email" },
          { key: "role", header: "Role", render: (row) => row.role ?? "—" },
          { key: "consentMarketing", header: "Marketing consent", render: (row) => <Badge tone={row.consentMarketing ? "success" : "warning"}>{row.consentMarketing ? "Consented" : "No consent"}</Badge> },
        ]}
        rows={contacts.data?.items}
        loading={contacts.isLoading}
        error={contacts.error}
        onRetry={() => contacts.refetch()}
        empty={{ title: "No contacts", description: "Add the people you work with at each company." }}
        page={contacts.data?.page}
        totalPages={contacts.data?.totalPages}
        onPageChange={setPage}
      />

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="New contact"
        footer={
          <>
            <Button variant="ghost" size="sm" onClick={() => setOpen(false)}>Cancel</Button>
            <Button size="sm" loading={create.isPending} onClick={() => create.mutate()}>Create contact</Button>
          </>
        }
      >
        <div className="space-y-4">
          <Field label="Full name" htmlFor="c-name" required>
            <Input id="c-name" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} />
          </Field>
          <Field label="Email" htmlFor="c-email" required>
            <Input id="c-email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Phone" htmlFor="c-phone">
              <Input id="c-phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            </Field>
            <Field label="Role" htmlFor="c-role">
              <Input id="c-role" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} />
            </Field>
          </div>
          <Checkbox
            id="c-consent"
            checked={form.consentMarketing}
            onChange={(e) => setForm({ ...form, consentMarketing: e.target.checked })}
            label="This person has given explicit consent to receive marketing email"
          />
        </div>
      </Modal>
    </div>
  );
}
