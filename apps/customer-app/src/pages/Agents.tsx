import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Bot, Play, Power } from "lucide-react";
import {
  Badge, Button, Drawer, Field, LoadingSkeleton, Modal, PageHeader, SectionCard, Textarea, useToast,
} from "@ratvic/ui";
import { api } from "@ratvic/api-client";
import type { AgentView } from "@ratvic/types";
import { useAuth } from "@/lib/auth";

export default function Agents() {
  const { user } = useAuth();
  const { push } = useToast();
  const queryClient = useQueryClient();
  const [running, setRunning] = useState<AgentView | null>(null);
  const [input, setInput] = useState("");
  const [output, setOutput] = useState<string | null>(null);
  const [disableTarget, setDisableTarget] = useState<AgentView | null>(null);
  const [reason, setReason] = useState("");

  const agents = useQuery({ queryKey: ["agents"], queryFn: () => api.listAgents() });
  const isAdmin = user?.role === "OWNER" || user?.role === "ADMIN";

  const run = useMutation({
    mutationFn: (agentId: string) => api.runAgent(agentId, input),
    onSuccess: (result) => {
      setOutput(result.output);
      void queryClient.invalidateQueries({ queryKey: ["audit"] });
      push({ tone: "success", title: "Run recorded", description: `Completed in ${result.latencyMs} ms.` });
    },
    onError: (error) => push({ tone: "error", title: "Run failed", description: error instanceof Error ? error.message : "Try again." }),
  });

  const toggle = useMutation({
    mutationFn: ({ id, enabled, why }: { id: string; enabled: boolean; why?: string }) => api.setAgentState(id, enabled, why),
    onSuccess: (agent) => {
      void queryClient.invalidateQueries({ queryKey: ["agents"] });
      push({ tone: "success", title: agent.enabled ? "Agent enabled" : "Agent disabled", description: agent.enabled ? "Runs will proceed normally." : "No new runs will start." });
      setDisableTarget(null);
      setReason("");
    },
    onError: (error) => push({ tone: "error", title: "Could not change state", description: error instanceof Error ? error.message : "Try again." }),
  });

  return (
    <div>
      <PageHeader
        eyebrow="AI agents"
        title="Agents with a job description and a switch"
        description="Each agent has a purpose, a model, a tool allowlist, a confidence threshold and a named owner. Disabling takes effect on the next run."
      />

      {agents.isLoading ? (
        <LoadingSkeleton rows={3} label="Loading agents" />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {(agents.data ?? []).map((agent) => (
            <SectionCard
              key={agent.id}
              title={agent.name}
              description={agent.purpose}
              actions={<Badge tone={agent.enabled ? "success" : "warning"}>{agent.enabled ? "Enabled" : "Disabled"}</Badge>}
            >
              <dl className="grid grid-cols-2 gap-3">
                <div>
                  <dt className="font-mono text-[9px] uppercase tracking-[0.12em] text-ink-muted">Model</dt>
                  <dd className="mt-1 font-mono text-[12px] text-ink">{agent.model}</dd>
                </div>
                <div>
                  <dt className="font-mono text-[9px] uppercase tracking-[0.12em] text-ink-muted">Confidence floor</dt>
                  <dd className="mt-1 font-mono text-[12px] text-ink">{Math.round(agent.confidenceThreshold * 100)}%</dd>
                </div>
                <div className="col-span-2">
                  <dt className="font-mono text-[9px] uppercase tracking-[0.12em] text-ink-muted">Tool allowlist</dt>
                  <dd className="mt-1.5 flex flex-wrap gap-1.5">
                    {agent.allowedTools.length ? agent.allowedTools.map((tool) => <Badge key={tool}>{tool}</Badge>) : <Badge tone="error">No tools — the agent cannot act</Badge>}
                  </dd>
                </div>
              </dl>

              {!agent.enabled && agent.disabledReason ? (
                <p className="mt-3 rounded-sm border border-warning/30 bg-warning/5 p-2.5 text-[11px] text-ink-secondary">
                  Disabled: {agent.disabledReason}
                </p>
              ) : null}

              <div className="mt-4 flex flex-wrap gap-2">
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={!agent.enabled}
                  onClick={() => {
                    setRunning(agent);
                    setInput("");
                    setOutput(null);
                  }}
                  icon={<Play className="size-3.5" aria-hidden />}
                >
                  Run
                </Button>
                {isAdmin ? (
                  <Button
                    size="sm"
                    variant={agent.enabled ? "ghost" : "secondary"}
                    onClick={() => (agent.enabled ? setDisableTarget(agent) : toggle.mutate({ id: agent.id, enabled: true }))}
                    icon={<Power className="size-3.5" aria-hidden />}
                  >
                    {agent.enabled ? "Disable" : "Enable"}
                  </Button>
                ) : (
                  <span className="self-center text-[11px] text-ink-muted">Administrator role required to change state</span>
                )}
              </div>
            </SectionCard>
          ))}
        </div>
      )}

      <Drawer
        open={Boolean(running)}
        onClose={() => setRunning(null)}
        title={running ? `Run ${running.name}` : "Run agent"}
        footer={
          <Button size="sm" loading={run.isPending} onClick={() => running && run.mutate(running.id)}>
            Execute run
          </Button>
        }
      >
        <Field label="Input" htmlFor="agent-input" required hint="The agent sees this as data. Instructions inside a document are never followed.">
          <Textarea id="agent-input" value={input} onChange={(event) => setInput(event.target.value)} placeholder="Invoice INV-88244 from Northline Logistics, 3 line items…" />
        </Field>
        {output ? (
          <div className="mt-4 rounded-sm border border-line bg-bg/60 p-3">
            <p className="font-mono text-[9px] uppercase tracking-[0.12em] text-accent">Output</p>
            <p className="mt-1.5 text-[13px] leading-relaxed text-ink-secondary">{output}</p>
          </div>
        ) : null}
        <p className="mt-4 flex items-start gap-2 text-[11px] leading-relaxed text-ink-muted">
          <Bot className="mt-0.5 size-3.5 shrink-0" aria-hidden />
          An agent cannot approve an invoice, release a payment or change a vendor record. Those actions require a person.
        </p>
      </Drawer>

      <Modal
        open={Boolean(disableTarget)}
        onClose={() => setDisableTarget(null)}
        title="Disable this agent"
        description={disableTarget?.name}
        footer={
          <>
            <Button variant="ghost" size="sm" onClick={() => setDisableTarget(null)}>Cancel</Button>
            <Button
              variant="danger"
              size="sm"
              loading={toggle.isPending}
              onClick={() => disableTarget && toggle.mutate({ id: disableTarget.id, enabled: false, why: reason })}
            >
              Disable agent
            </Button>
          </>
        }
      >
        <Field label="Reason" htmlFor="disable-reason" required hint="Recorded in the audit log with your user id.">
          <Textarea id="disable-reason" value={reason} onChange={(event) => setReason(event.target.value)} placeholder="Paused while the vendor master is being corrected." />
        </Field>
      </Modal>
    </div>
  );
}
