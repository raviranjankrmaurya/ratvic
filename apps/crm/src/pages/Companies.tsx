import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { Button, DataTable, Field, Input, Modal, PageHeader, useToast } from "@ratvic/ui";
import { api } from "@ratvic/api-client";

export default function Companies() {
  const [page, setPage] = useState(0);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: "", domain: "", industry: "", employeeCount: "" });
  const { push } = useToast();
  const queryClient = useQueryClient();

  const companies = useQuery({ queryKey: ["crm", "companies", page], queryFn: () => api.listCompanies({ page, size: 10 }) });

  const create = useMutation({
    mutationFn: () => api.createCompany({ ...form, employeeCount: Number(form.employeeCount || 0) }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["crm", "companies"] });
      push({ tone: "success", title: "Company created" });
      setOpen(false);
      setForm({ name: "", domain: "", industry: "", employeeCount: "" });
    },
    onError: (error) => push({ tone: "error", title: "Could not create company", description: error instanceof Error ? error.message : "Try again." }),
  });

  return (
    <div>
      <PageHeader
        eyebrow="Companies"
        title="Accounts"
        description="The organisations in your pipeline, with the industry and size that drive qualification."
        actions={<Button size="sm" onClick={() => setOpen(true)} icon={<Plus className="size-3.5" aria-hidden />}>New company</Button>}
      />
      <DataTable
        caption="Companies"
        columns={[
          { key: "name", header: "Company", render: (row) => <span className="text-ink">{row.name}</span> },
          { key: "domain", header: "Domain", render: (row) => <span className="font-mono text-[11px]">{row.domain ?? "—"}</span> },
          { key: "industry", header: "Industry", render: (row) => row.industry ?? "—" },
          { key: "employeeCount", header: "Employees", align: "right", render: (row) => row.employeeCount ?? "—" },
          { key: "country", header: "Country" },
        ]}
        rows={companies.data?.items}
        loading={companies.isLoading}
        error={companies.error}
        onRetry={() => companies.refetch()}
        empty={{ title: "No companies", description: "Add the accounts you are pursuing." }}
        page={companies.data?.page}
        totalPages={companies.data?.totalPages}
        onPageChange={setPage}
      />

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="New company"
        footer={
          <>
            <Button variant="ghost" size="sm" onClick={() => setOpen(false)}>Cancel</Button>
            <Button size="sm" loading={create.isPending} onClick={() => create.mutate()}>Create company</Button>
          </>
        }
      >
        <div className="space-y-4">
          <Field label="Company name" htmlFor="co-name" required>
            <Input id="co-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Domain" htmlFor="co-domain">
              <Input id="co-domain" value={form.domain} onChange={(e) => setForm({ ...form, domain: e.target.value })} placeholder="company.example" />
            </Field>
            <Field label="Industry" htmlFor="co-industry">
              <Input id="co-industry" value={form.industry} onChange={(e) => setForm({ ...form, industry: e.target.value })} placeholder="Manufacturing" />
            </Field>
          </div>
          <Field label="Employees" htmlFor="co-size">
            <Input id="co-size" type="number" min="0" value={form.employeeCount} onChange={(e) => setForm({ ...form, employeeCount: e.target.value })} />
          </Field>
        </div>
      </Modal>
    </div>
  );
}
