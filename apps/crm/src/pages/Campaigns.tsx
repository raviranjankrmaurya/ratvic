import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CalendarClock, Plus, Send } from "lucide-react";
import {
  Badge, Button, DataTable, Field, Input, Modal, PageHeader, SectionCard, Select, StatCard, useToast,
} from "@ratvic/ui";
import { api } from "@ratvic/api-client";
import type { Campaign } from "@ratvic/types";

export default function Campaigns() {
  const [page, setPage] = useState(0);
  const [createOpen, setCreateOpen] = useState(false);
  const [scheduleTarget, setScheduleTarget] = useState<Campaign | null>(null);
  const [sendTarget, setSendTarget] = useState<Campaign | null>(null);
  const [when, setWhen] = useState("");
  const [form, setForm] = useState({ name: "", subject: "", preheader: "", segmentId: "seg-1", templateId: "tpl-1" });
  const { push } = useToast();
  const queryClient = useQueryClient();

  const campaigns = useQuery({ queryKey: ["crm", "campaigns", page], queryFn: () => api.listCampaigns({ page, size: 10 }) });
  const audience = useQuery({ queryKey: ["crm", "audience", 0], queryFn: () => api.listEmailContacts({ page: 0, size: 100 }) });
  const stats = useQuery({
    queryKey: ["crm", "campaign-stats", sendTarget?.id],
    queryFn: () => api.campaignStats(sendTarget!.id),
    enabled: Boolean(sendTarget),
  });

  const consenting = audience.data?.items.filter((c) => c.consent && c.status === "ACTIVE").length ?? 0;
  const suppressed = audience.data?.items.filter((c) => !c.consent || c.status !== "ACTIVE").length ?? 0;

  const create = useMutation({
    mutationFn: () => api.createCampaign(form),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["crm", "campaigns"] });
      push({ tone: "success", title: "Campaign created", description: "Saved as a draft. Nothing has been sent." });
      setCreateOpen(false);
      setForm({ name: "", subject: "", preheader: "", segmentId: "seg-1", templateId: "tpl-1" });
    },
    onError: (error) => push({ tone: "error", title: "Could not create campaign", description: error instanceof Error ? error.message : "Try again." }),
  });

  const schedule = useMutation({
    mutationFn: () => api.scheduleCampaign(scheduleTarget!.id, new Date(when).toISOString()),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["crm", "campaigns"] });
      push({ tone: "success", title: "Campaign scheduled", description: "The backend dispatcher sends it when due." });
      setScheduleTarget(null);
      setWhen("");
    },
    onError: (error) => push({ tone: "error", title: "Could not schedule", description: error instanceof Error ? error.message : "Try again." }),
  });

  const send = useMutation({
    mutationFn: () => api.sendCampaign(sendTarget!.id),
    onSuccess: (result) => {
      void queryClient.invalidateQueries({ queryKey: ["crm", "campaigns"] });
      void queryClient.invalidateQueries({ queryKey: ["crm", "campaign-stats"] });
      const sent = Number(result.sent ?? 0);
      const skipped = Number(result.skipped ?? 0);
      push({
        tone: "success",
        title: "Campaign dispatched",
        description: `${sent} delivered, ${skipped} skipped for consent or suppression.`,
      });
      setSendTarget(null);
    },
    onError: (error) => push({ tone: "error", title: "Send failed", description: error instanceof Error ? error.message : "Try again." }),
  });

  return (
    <div>
      <PageHeader
        eyebrow="Email campaigns"
        title="Campaigns"
        description="Delivery is handled by Resend. Consent and suppression are enforced server-side at send time, not at list-build time."
        actions={<Button size="sm" onClick={() => setCreateOpen(true)} icon={<Plus className="size-3.5" aria-hidden />}>New campaign</Button>}
      />

      <div className="grid gap-3 sm:grid-cols-3">
        <StatCard label="Sendable audience" value={consenting} tone="success" detail="Consent recorded and active" />
        <StatCard label="Excluded" value={suppressed} tone="warning" detail="No consent, unsubscribed or bounced" />
        <StatCard label="Campaigns" value={campaigns.data?.total ?? 0} />
      </div>

      <div className="mt-6">
        <DataTable
          caption="Email campaigns"
          columns={[
            { key: "name", header: "Campaign", render: (row) => <span className="text-ink">{row.name}<span className="block text-[11px] text-ink-muted">{row.subject}</span></span> },
            { key: "status", header: "Status", render: (row) => <Badge tone={row.status === "SENT" ? "success" : row.status === "SCHEDULED" ? "accent" : "neutral"}>{row.status}</Badge> },
            { key: "sentCount", header: "Sent", align: "right" },
            { key: "skippedCount", header: "Skipped", align: "right" },
            {
              key: "actions",
              header: "",
              align: "right",
              render: (row) => (
                <span className="flex justify-end gap-1.5">
                  {row.status !== "SENT" ? (
                    <>
                      <Button size="sm" variant="ghost" onClick={() => setScheduleTarget(row)} icon={<CalendarClock className="size-3.5" aria-hidden />}>
                        Schedule
                      </Button>
                      <Button size="sm" variant="secondary" onClick={() => setSendTarget(row)} icon={<Send className="size-3.5" aria-hidden />}>
                        Send
                      </Button>
                    </>
                  ) : (
                    <Button size="sm" variant="ghost" onClick={() => setSendTarget(row)}>View stats</Button>
                  )}
                </span>
              ),
            },
          ]}
          rows={campaigns.data?.items}
          loading={campaigns.isLoading}
          error={campaigns.error}
          onRetry={() => campaigns.refetch()}
          empty={{ title: "No campaigns", description: "Create a draft, review the audience, then schedule or send." }}
          page={campaigns.data?.page}
          totalPages={campaigns.data?.totalPages}
          onPageChange={setPage}
        />
      </div>

      <SectionCard title="Consent policy" description="Enforced in CampaignService.send" className="mt-6">
        <ul className="space-y-2 text-[12px] leading-relaxed text-ink-secondary">
          <li>Every recipient is re-checked for consent and suppression at the moment of sending.</li>
          <li>A contact who withdraws consent between scheduling and dispatch is skipped, and the skip is recorded.</li>
          <li>Bounces and complaints permanently move an address to the suppression list.</li>
          <li>Every email carries a signed one-click unsubscribe link; the token is an HMAC of the address.</li>
        </ul>
      </SectionCard>

      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="New campaign"
        description="Created as a draft. Nothing is sent until you schedule or dispatch it."
        footer={
          <>
            <Button variant="ghost" size="sm" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button size="sm" loading={create.isPending} onClick={() => create.mutate()}>Save draft</Button>
          </>
        }
      >
        <div className="space-y-4">
          <Field label="Internal name" htmlFor="camp-name" required>
            <Input id="camp-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="November operations note" />
          </Field>
          <Field label="Subject line" htmlFor="camp-subject" required>
            <Input id="camp-subject" value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} placeholder="A shorter exception list" />
          </Field>
          <Field label="Preheader" htmlFor="camp-preheader">
            <Input id="camp-preheader" value={form.preheader} onChange={(e) => setForm({ ...form, preheader: e.target.value })} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Segment" htmlFor="camp-segment" required>
              <Select id="camp-segment" value={form.segmentId} onChange={(e) => setForm({ ...form, segmentId: e.target.value })}>
                <option value="seg-1">All consenting contacts</option>
                <option value="seg-2">Manufacturing</option>
              </Select>
            </Field>
            <Field label="Template" htmlFor="camp-template" required>
              <Select id="camp-template" value={form.templateId} onChange={(e) => setForm({ ...form, templateId: e.target.value })}>
                <option value="tpl-1">Operations note</option>
              </Select>
            </Field>
          </div>
        </div>
      </Modal>

      <Modal
        open={Boolean(scheduleTarget)}
        onClose={() => setScheduleTarget(null)}
        title="Schedule campaign"
        description={scheduleTarget?.name}
        footer={
          <>
            <Button variant="ghost" size="sm" onClick={() => setScheduleTarget(null)}>Cancel</Button>
            <Button size="sm" loading={schedule.isPending} disabled={!when} onClick={() => schedule.mutate()}>Schedule</Button>
          </>
        }
      >
        <Field label="Send at" htmlFor="camp-when" required hint="The backend dispatcher checks for due campaigns every minute.">
          <Input id="camp-when" type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} />
        </Field>
      </Modal>

      <Modal
        open={Boolean(sendTarget)}
        onClose={() => setSendTarget(null)}
        title={sendTarget?.status === "SENT" ? "Delivery stats" : "Send campaign now"}
        description={sendTarget?.name}
        footer={
          sendTarget?.status === "SENT" ? (
            <Button size="sm" variant="secondary" onClick={() => setSendTarget(null)}>Close</Button>
          ) : (
            <>
              <Button variant="ghost" size="sm" onClick={() => setSendTarget(null)}>Cancel</Button>
              <Button size="sm" loading={send.isPending} onClick={() => send.mutate()}>Send to {consenting} contacts</Button>
            </>
          )
        }
      >
        {sendTarget?.status === "SENT" && stats.data ? (
          <dl className="grid grid-cols-2 gap-3">
            {[
              { k: "Total", v: stats.data.total },
              { k: "Delivered", v: stats.data.sent },
              { k: "Delivery rate", v: `${stats.data.deliveryRate}%` },
              { k: "Skipped", v: stats.data.byStatus.SKIPPED_NO_CONSENT ?? 0 },
            ].map((row) => (
              <div key={row.k} className="rounded-sm border border-line bg-bg/50 p-3">
                <dt className="font-mono text-[9px] uppercase tracking-[0.12em] text-ink-muted">{row.k}</dt>
                <dd className="mt-1 text-lg text-ink">{row.v}</dd>
              </div>
            ))}
          </dl>
        ) : (
          <div className="space-y-3">
            <p className="text-[13px] leading-relaxed text-ink-secondary">
              This will send to <span className="text-ink">{consenting}</span> consenting contacts. {suppressed} contacts will be
              skipped because they have no consent, have unsubscribed, or previously bounced.
            </p>
            <p className="rounded-sm border border-line bg-bg/60 p-3 text-[11px] leading-relaxed text-ink-muted">
              Delivery is recorded per recipient with the provider message id, so a failure can be retried without sending
              a duplicate.
            </p>
          </div>
        )}
      </Modal>
    </div>
  );
}
