import { useQuery } from "@tanstack/react-query";
import {
  Activity, Boxes, Building2, FileStack, Headphones, ImageIcon, LayoutDashboard, Plug, Settings2, ShieldCheck,
  Users, Wallet,
} from "lucide-react";
import { AppShell, type AppNavSection } from "@ratvic/ui";
import { api } from "@ratvic/api-client";
import { useAuth } from "@/lib/auth";

export function ConsoleShell() {
  const { user, signOut, mode } = useAuth();
  const agents = useQuery({ queryKey: ["agents"], queryFn: () => api.listAgents() });

  const sections: AppNavSection[] = [
    {
      title: "Platform",
      items: [
        { label: "Overview", to: "/overview", icon: <LayoutDashboard className="size-4" aria-hidden /> },
        { label: "Organisations", to: "/organisations", icon: <Building2 className="size-4" aria-hidden /> },
        { label: "Users", to: "/users", icon: <Users className="size-4" aria-hidden /> },
        { label: "Products", to: "/products", icon: <Boxes className="size-4" aria-hidden /> },
      ],
    },
    {
      title: "Operations",
      items: [
        { label: "Agents", to: "/agents", icon: <ShieldCheck className="size-4" aria-hidden />, badge: agents.data?.filter((a) => !a.enabled).length },
        { label: "Integrations", to: "/integrations", icon: <Plug className="size-4" aria-hidden /> },
        { label: "Projects", to: "/projects", icon: <FileStack className="size-4" aria-hidden /> },
        { label: "Media library", to: "/media", icon: <ImageIcon className="size-4" aria-hidden /> },
        { label: "CMS", to: "/cms", icon: <FileStack className="size-4" aria-hidden /> },
      ],
    },
    {
      title: "Commercial",
      items: [
        { label: "Billing", to: "/billing", icon: <Wallet className="size-4" aria-hidden /> },
        { label: "Support", to: "/support", icon: <Headphones className="size-4" aria-hidden /> },
      ],
    },
    {
      title: "Governance",
      items: [
        { label: "Audit & security", to: "/audit", icon: <Activity className="size-4" aria-hidden /> },
        { label: "System configuration", to: "/configuration", icon: <Settings2 className="size-4" aria-hidden /> },
      ],
    },
  ];

  if (!user) return null;

  return (
    <AppShell
      product="Console"
      sections={sections}
      user={{ name: user.fullName, email: user.email, role: user.role, organisation: user.organisationName }}
      mode={mode}
      onSignOut={signOut}
    />
  );
}
