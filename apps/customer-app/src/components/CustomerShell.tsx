import { useQuery } from "@tanstack/react-query";
import {
  Activity, Bot, FileText, Gauge, LayoutDashboard, ListChecks, Plug, Settings, ShieldCheck, Users, Workflow,
} from "lucide-react";
import { AppShell, type AppNavSection } from "@ratvic/ui";
import { api } from "@ratvic/api-client";
import { useAuth } from "@/lib/auth";

export function CustomerShell() {
  const { user, signOut, mode } = useAuth();

  // Badge counts come from the API; they are never hardcoded.
  const { data: summary } = useQuery({ queryKey: ["analytics", "summary"], queryFn: () => api.analyticsSummary(), refetchInterval: 60_000 });

  const sections: AppNavSection[] = [
    {
      title: "Workspace",
      items: [
        { label: "Overview", to: "/overview", icon: <LayoutDashboard className="size-4" aria-hidden /> },
        { label: "Invoice reconciliation", to: "/reconciliation", icon: <ListChecks className="size-4" aria-hidden /> },
        { label: "Approvals", to: "/approvals", icon: <ShieldCheck className="size-4" aria-hidden />, badge: summary?.pendingApprovals },
        { label: "Documents", to: "/documents", icon: <FileText className="size-4" aria-hidden /> },
      ],
    },
    {
      title: "Intelligence",
      items: [
        { label: "AI agents", to: "/agents", icon: <Bot className="size-4" aria-hidden /> },
        { label: "Automations", to: "/automations", icon: <Workflow className="size-4" aria-hidden /> },
        { label: "Integrations", to: "/integrations", icon: <Plug className="size-4" aria-hidden /> },
      ],
    },
    {
      title: "Evidence",
      items: [
        { label: "Analytics", to: "/analytics", icon: <Gauge className="size-4" aria-hidden /> },
        { label: "Audit logs", to: "/audit-logs", icon: <Activity className="size-4" aria-hidden /> },
      ],
    },
    {
      title: "Organisation",
      items: [
        { label: "Settings", to: "/settings", icon: <Settings className="size-4" aria-hidden /> },
        { label: "User management", to: "/users", icon: <Users className="size-4" aria-hidden /> },
      ],
    },
  ];

  if (!user) return null;

  return (
    <AppShell
      product="Workspace"
      sections={sections}
      user={{ name: user.fullName, email: user.email, role: user.role, organisation: user.organisationName }}
      mode={mode}
      onSignOut={signOut}
    />
  );
}
