import { useQuery } from "@tanstack/react-query";
import {
  Activity, Building2, CheckSquare, FileText, Gauge, KanbanSquare, Mail, Target, UserRound, Users,
} from "lucide-react";
import { AppShell, type AppNavSection } from "@ratvic/ui";
import { api } from "@ratvic/api-client";
import { useAuth } from "@/lib/auth";

export function CrmShell() {
  const { user, signOut, mode } = useAuth();
  const leads = useQuery({ queryKey: ["crm", "leads", 0], queryFn: () => api.listLeads({ page: 0, size: 1 }) });
  const tasks = useQuery({ queryKey: ["crm", "tasks"], queryFn: () => api.listTasks({ page: 0, size: 1 }) });

  const sections: AppNavSection[] = [
    {
      title: "Pipeline",
      items: [
        { label: "Leads", to: "/leads", icon: <Target className="size-4" aria-hidden />, badge: leads.data?.total },
        { label: "Deals", to: "/deals", icon: <KanbanSquare className="size-4" aria-hidden /> },
        { label: "Pipeline", to: "/pipeline", icon: <Gauge className="size-4" aria-hidden /> },
        { label: "Proposals", to: "/proposals", icon: <FileText className="size-4" aria-hidden /> },
      ],
    },
    {
      title: "Relationships",
      items: [
        { label: "Contacts", to: "/contacts", icon: <UserRound className="size-4" aria-hidden /> },
        { label: "Companies", to: "/companies", icon: <Building2 className="size-4" aria-hidden /> },
        { label: "Activities", to: "/activities", icon: <Activity className="size-4" aria-hidden /> },
        { label: "Tasks", to: "/tasks", icon: <CheckSquare className="size-4" aria-hidden />, badge: tasks.data?.total },
      ],
    },
    {
      title: "Marketing",
      items: [
        { label: "Email campaigns", to: "/campaigns", icon: <Mail className="size-4" aria-hidden /> },
        { label: "Audience & consent", to: "/audience", icon: <Users className="size-4" aria-hidden /> },
        { label: "Reports", to: "/reports", icon: <Gauge className="size-4" aria-hidden /> },
      ],
    },
  ];

  if (!user) return null;

  return (
    <AppShell
      product="CRM"
      sections={sections}
      user={{ name: user.fullName, email: user.email, role: user.role, organisation: user.organisationName }}
      mode={mode}
      onSignOut={signOut}
    />
  );
}
