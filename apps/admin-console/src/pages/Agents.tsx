import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Power } from "lucide-react";
import { Badge, Button, DataTable, PageHeader, useToast } from "@ratvic/ui";
import { api } from "@ratvic/api-client";

export default function Agents() {
  const { push } = useToast();
  const queryClient = useQueryClient();
  const agents = useQuery({ queryKey: ["agents"], queryFn: () => api.listAgents() });

  const toggle = useMutation({
    mutationFn: ({ id, enabled }: { id: string; enabled: boolean }) => api.setAgentState(id, enabled, enabled ? undefined : "Disabled from the administration console"),
    onSuccess: (agent) => {
      void queryClient.invalidateQueries({ queryKey: ["agents"] });
      push({ tone: "success", title: agent.enabled ? "Agent enabled" : "Agent disabled", description: "Takes effect on the next run." });
    },
    onError: (error) => push({ tone: "error", title: "Could not change state", description: error instanceof Error ? error.message : "Try again." }),
  });

  return (
    <div>
      <PageHeader
        eyebrow="Agent management"
        title="Agents across the platform"
        description="Tool allowlists, confidence floors and emergency disable. A disabled agent cannot start a run."
      />
      <DataTable
        caption="Configured agents"
        columns={[
          { key: "name", header: "Agent", render: (row) => <span className="text-ink">{row.name}</span> },
          { key: "model", header: "Model", render: (row) => <span className="font-mono text-[11px]">{row.model}</span> },
          { key: "tools", header: "Tools", render: (row) => <span className="text-xs">{row.allowedTools.join(", ") || "none"}</span> },
          { key: "threshold", header: "Floor", align: "right", render: (row) => `${Math.round(row.confidenceThreshold * 100)}%` },
          { key: "enabled", header: "State", render: (row) => <Badge tone={row.enabled ? "success" : "warning"}>{row.enabled ? "Enabled" : "Disabled"}</Badge> },
          {
            key: "actions",
            header: "",
            align: "right",
            render: (row) => (
              <Button size="sm" variant="ghost" onClick={() => toggle.mutate({ id: row.id, enabled: !row.enabled })} icon={<Power className="size-3.5" aria-hidden />}>
                {row.enabled ? "Disable" : "Enable"}
              </Button>
            ),
          },
        ]}
        rows={agents.data}
        loading={agents.isLoading}
        error={agents.error}
        onRetry={() => agents.refetch()}
        empty={{ title: "No agents configured", description: "Agents are configured per organisation in the customer workspace." }}
      />
    </div>
  );
}
