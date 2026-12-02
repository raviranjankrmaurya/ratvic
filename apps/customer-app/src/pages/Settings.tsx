import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Badge, Button, Checkbox, Field, FormAlert, Input, LoadingSkeleton, PageHeader, RoleGate, SectionCard, useToast } from "@ratvic/ui";
import { api } from "@ratvic/api-client";
import { useAuth } from "@/lib/auth";

export default function Settings() {
  const { user } = useAuth();
  const { push } = useToast();
  const queryClient = useQueryClient();
  const settings = useQuery({ queryKey: ["tolerances"], queryFn: () => api.getTolerances() });
  const organisation = useQuery({ queryKey: ["organisation"], queryFn: () => api.getOrganisation() });

  const [form, setForm] = useState({
    priceTolerancePct: 0.5,
    quantityToleranceUnits: 0,
    requireReceipt: true,
    amountTolerance: 1,
    minConfidence: 0.75,
    secondApproverAbove: 500000,
  });

  useEffect(() => {
    if (settings.data) {
      const { version: _version, ...rest } = settings.data;
      setForm(rest);
    }
  }, [settings.data]);

  const save = useMutation({
    mutationFn: () => api.updateTolerances(form),
    onSuccess: (updated) => {
      void queryClient.invalidateQueries({ queryKey: ["tolerances"] });
      push({ tone: "success", title: "Policy saved", description: `Now at version ${updated.version}. Future matches record this version.` });
    },
    onError: (error) => push({ tone: "error", title: "Could not save", description: error instanceof Error ? error.message : "Try again." }),
  });

  if (settings.isLoading) return <LoadingSkeleton rows={4} label="Loading settings" />;

  return (
    <div>
      <PageHeader
        eyebrow="Settings"
        title="Organisation settings"
        description="Tolerance policy, approval thresholds and organisation details. Every change is versioned and audited."
        actions={<Badge tone="accent">Policy v{settings.data?.version}</Badge>}
      />

      <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
        <SectionCard title="Reconciliation policy" description="Applies to every match from the next evaluation">
          <RoleGate allowed={["OWNER", "ADMIN"]} role={user?.role ?? "VIEWER"}>
            <form
              className="space-y-4"
              onSubmit={(event) => {
                event.preventDefault();
                save.mutate();
              }}
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Price tolerance (%)" htmlFor="price-tolerance" required hint="Absolute percentage difference on unit price.">
                  <Input id="price-tolerance" type="number" step="0.01" min="0" max="25" value={form.priceTolerancePct} onChange={(e) => setForm({ ...form, priceTolerancePct: Number(e.target.value) })} />
                </Field>
                <Field label="Quantity tolerance (units)" htmlFor="qty-tolerance" required hint="Zero means an exact quantity match is required.">
                  <Input id="qty-tolerance" type="number" step="1" min="0" value={form.quantityToleranceUnits} onChange={(e) => setForm({ ...form, quantityToleranceUnits: Number(e.target.value) })} />
                </Field>
                <Field label="Amount tolerance (₹)" htmlFor="amount-tolerance" required hint="Used for tax and total comparisons.">
                  <Input id="amount-tolerance" type="number" step="0.01" min="0" value={form.amountTolerance} onChange={(e) => setForm({ ...form, amountTolerance: Number(e.target.value) })} />
                </Field>
                <Field label="Minimum extraction confidence" htmlFor="min-confidence" required hint="Below this, the line is routed to review.">
                  <Input id="min-confidence" type="number" step="0.01" min="0" max="1" value={form.minConfidence} onChange={(e) => setForm({ ...form, minConfidence: Number(e.target.value) })} />
                </Field>
                <Field label="Second approver above (₹)" htmlFor="second-approver" required hint="Two different approvers required above this amount.">
                  <Input id="second-approver" type="number" step="1000" min="0" value={form.secondApproverAbove} onChange={(e) => setForm({ ...form, secondApproverAbove: Number(e.target.value) })} />
                </Field>
              </div>
              <Checkbox
                id="require-receipt"
                checked={form.requireReceipt}
                onChange={(e) => setForm({ ...form, requireReceipt: e.target.checked })}
                label="Require a goods receipt before an invoice can match (three-way match)"
              />
              <FormAlert tone="info">
                Saving creates a new policy version. Existing match records keep the version they were evaluated with, so
                historical decisions stay explainable.
              </FormAlert>
              <Button type="submit" size="sm" loading={save.isPending}>
                Save policy
              </Button>
            </form>
          </RoleGate>
        </SectionCard>

        <div className="space-y-6">
          <SectionCard title="Organisation" description="Managed by an administrator">
            <dl className="space-y-3 text-[13px]">
              {[
                { k: "Name", v: organisation.data?.name ?? "—" },
                { k: "Slug", v: organisation.data?.slug ?? "—" },
                { k: "Plan", v: organisation.data?.planCode ?? "—" },
                { k: "Status", v: organisation.data?.status ?? "—" },
                { k: "Your role", v: user?.role ?? "—" },
              ].map((row) => (
                <div key={row.k} className="flex items-center justify-between gap-3 border-b border-line/60 pb-2 last:border-0">
                  <dt className="text-ink-muted">{row.k}</dt>
                  <dd className="text-ink">{row.v}</dd>
                </div>
              ))}
            </dl>
          </SectionCard>

          <SectionCard title="Data isolation" description="Two independent controls">
            <ul className="space-y-2 text-[12px] leading-relaxed text-ink-secondary">
              <li>Every repository query is organisation-scoped by signature.</li>
              <li>PostgreSQL row-level security filters by session tenant as a second control.</li>
              <li>Isolation is proven by an automated test suite, not by policy alone.</li>
            </ul>
          </SectionCard>
        </div>
      </div>
    </div>
  );
}
