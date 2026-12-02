import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Badge, Button, Field, PageHeader, SectionCard, Select, Textarea, LoadingSkeleton, useToast } from "@ratvic/ui";
import { api } from "@ratvic/api-client";

export default function Activities() {
  const [type, setType] = useState("NOTE");
  const [summary, setSummary] = useState("");
  const [page, setPage] = useState(0);
  const { push } = useToast();
  const queryClient = useQueryClient();

  const activities = useQuery({ queryKey: ["crm", "activities", page], queryFn: () => api.listActivities({ page, size: 15 }) });

  const log = useMutation({
    mutationFn: () => api.logActivity({ type, summary }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["crm", "activities"] });
      push({ tone: "success", title: "Activity logged" });
      setSummary("");
    },
    onError: (error) => push({ tone: "error", title: "Could not log activity", description: error instanceof Error ? error.message : "Try again." }),
  });

  return (
    <div>
      <PageHeader eyebrow="Activities" title="Activity log" description="What happened, when, and with whom. Written by the team, not inferred." />

      <SectionCard title="Log an activity">
        <div className="grid gap-4 sm:grid-cols-[180px_1fr_auto] sm:items-end">
          <Field label="Type" htmlFor="act-type">
            <Select id="act-type" value={type} onChange={(e) => setType(e.target.value)}>
              {["NOTE", "CALL", "EMAIL", "MEETING", "DEMO", "PROPOSAL_SENT"].map((t) => (
                <option key={t} value={t}>{t.replaceAll("_", " ")}</option>
              ))}
            </Select>
          </Field>
          <Field label="Summary" htmlFor="act-summary" required>
            <Textarea id="act-summary" value={summary} onChange={(e) => setSummary(e.target.value)} placeholder="Discussed the reconciliation pilot scope with the AP manager…" />
          </Field>
          <Button size="sm" loading={log.isPending} onClick={() => log.mutate()} disabled={summary.trim().length < 3}>
            Log activity
          </Button>
        </div>
      </SectionCard>

      <SectionCard title="Recent activity" description="Newest first" className="mt-6">
        {activities.isLoading ? (
          <LoadingSkeleton rows={4} label="Loading activity" />
        ) : (
          <>
            <ul className="divide-y divide-line">
              {(activities.data?.items ?? []).map((activity) => (
                <li key={activity.id} className="flex flex-wrap items-start justify-between gap-3 py-3">
                  <div>
                    <p className="text-[13px] text-ink">{activity.summary}</p>
                    <p className="mt-0.5 font-mono text-[10px] text-ink-muted">{new Date(activity.occurredAt).toLocaleString("en-IN")}</p>
                  </div>
                  <Badge>{activity.type.replaceAll("_", " ")}</Badge>
                </li>
              ))}
              {!activities.data?.items.length ? <li className="py-3 text-xs text-ink-muted">No activity recorded yet.</li> : null}
            </ul>
            {activities.data && activities.data.totalPages > 1 ? (
              <div className="mt-3 flex justify-between">
                <Button size="sm" variant="secondary" disabled={page === 0} onClick={() => setPage(page - 1)}>Previous</Button>
                <Button size="sm" variant="secondary" disabled={!activities.data.hasNext} onClick={() => setPage(page + 1)}>Next</Button>
              </div>
            ) : null}
          </>
        )}
      </SectionCard>
    </div>
  );
}
