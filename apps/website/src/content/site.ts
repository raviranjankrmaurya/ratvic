import type { NavItem } from "@ratvic/ui";

export const site = {
  name: "RATVIC",
  legalName: "RATVIC Technologies",
  positioning: "AI & Automation Technology Company",
  tagline: "Build. Integrate. Automate. Govern.",
  corePositioning: "Governed AI Operations Infrastructure",
  description:
    "RATVIC designs, integrates and operates intelligent systems that help businesses automate operations, connect workflows and scale with confidence.",
  email: "hello@ratvic.com",
  salesEmail: "newbusiness@ratvic.com",
  phone: "+91 80 4718 2200",
  address: "Level 6, Prestige Atrium, Central Street, Bengaluru 560001, India",
  hours: "Monday to Friday, 09:30–18:30 IST",
  url: "https://ratvic.com",
  social: [
    { label: "LinkedIn", href: "https://www.linkedin.com/company/ratvic" },
    { label: "GitHub", href: "https://github.com/ratvic" },
    { label: "X", href: "https://x.com/ratvic" },
  ],
} as const;

export const primaryNav: NavItem[] = [
  {
    label: "Services",
    to: "/services",
    mega: [
      {
        title: "Build",
        items: [
          { label: "AI Agent Development", to: "/services/ai-agent-development", description: "Task-bound agents with tool allowlists and audit trails." },
          { label: "Document Intelligence", to: "/services/document-intelligence", description: "Extraction and classification for operational documents." },
          { label: "Software Engineering", to: "/services/software-engineering", description: "Product and platform engineering, built to be maintained." },
        ],
      },
      {
        title: "Operate",
        items: [
          { label: "Business Process Automation", to: "/services/business-process-automation", description: "Deterministic workflows with human checkpoints." },
          { label: "AI Integration", to: "/services/ai-integration", description: "Connect models to the systems that already run your business." },
          { label: "AI Governance & Operations", to: "/services/ai-governance-operations", description: "Policy, evaluation, monitoring and emergency controls." },
        ],
      },
      {
        title: "Capabilities",
        items: [
          { label: "All services", to: "/services", description: "How the six service lines fit together." },
          { label: "Enterprise integrations", to: "/services/ai-integration", description: "ERP, CRM, finance and messaging systems." },
          { label: "Artificial intelligence", to: "/services", description: "Applied AI, not AI theatre." },
        ],
      },
    ],
    featured: {
      title: "Invoice & PO reconciliation",
      body: "A deterministic matching engine with AI-assisted extraction, exception routing and mandatory human approval.",
      to: "/solutions/invoice-po-reconciliation",
      cta: "See the workflow",
    },
  },
  {
    label: "Solutions",
    to: "/solutions",
    mega: [
      {
        title: "Solutions",
        items: [
          { label: "Solutions overview", to: "/solutions", description: "Where governed automation pays for itself first." },
          { label: "Invoice & PO Reconciliation", to: "/solutions/invoice-po-reconciliation", description: "Match, explain, route and approve — with a full trail." },
        ],
      },
      {
        title: "Platform",
        items: [
          { label: "Customer application", to: "/book-consultation", description: "See the reconciliation workspace in a guided session." },
          { label: "AI governance", to: "/services/ai-governance-operations", description: "Controls that make automation defensible." },
          { label: "Document intelligence", to: "/services/document-intelligence", description: "The extraction layer behind reconciliation." },
        ],
      },
    ],
  },
  {
    label: "Industries",
    to: "/industries",
    mega: [
      {
        title: "Industries",
        items: [
          { label: "Manufacturing", to: "/industries/manufacturing", description: "Production, procurement and plant operations." },
          { label: "Export & Supply Chain", to: "/industries/export-supply-chain", description: "Document-heavy cross-border trade." },
          { label: "Financial Operations", to: "/industries/financial-operations", description: "AP, AR, controls and reconciliation." },
          { label: "Logistics", to: "/industries/logistics", description: "Freight documentation and exception handling." },
          { label: "Professional Services", to: "/industries/professional-services", description: "Delivery operations and knowledge work." },
        ],
      },
    ],
  },
  { label: "Work", to: "/case-studies" },
  { label: "Insights", to: "/insights" },
  { label: "About", to: "/about" },
];

export const footerColumns = [
  {
    title: "Company",
    links: [
      { label: "About RATVIC", to: "/about" },
      { label: "Case studies", to: "/case-studies" },
      { label: "Insights", to: "/insights" },
      { label: "Contact", to: "/contact" },
      { label: "Book a consultation", to: "/book-consultation" },
    ],
  },
  {
    title: "Services",
    links: [
      { label: "AI Agent Development", to: "/services/ai-agent-development" },
      { label: "Business Process Automation", to: "/services/business-process-automation" },
      { label: "AI Integration", to: "/services/ai-integration" },
      { label: "Software Engineering", to: "/services/software-engineering" },
      { label: "Document Intelligence", to: "/services/document-intelligence" },
      { label: "AI Governance & Operations", to: "/services/ai-governance-operations" },
    ],
  },
  {
    title: "Solutions",
    links: [
      { label: "Solutions overview", to: "/solutions" },
      { label: "Invoice & PO Reconciliation", to: "/solutions/invoice-po-reconciliation" },
      { label: "Industries", to: "/industries" },
      { label: "Manufacturing", to: "/industries/manufacturing" },
      { label: "Export & Supply Chain", to: "/industries/export-supply-chain" },
    ],
  },
  {
    title: "Legal",
    links: [
      { label: "Privacy policy", to: "/privacy" },
      { label: "Terms & conditions", to: "/terms" },
      { label: "Security overview", to: "/services/ai-governance-operations" },
      { label: "Accessibility", to: "/about#accessibility" },
    ],
  },
] as const;

export const footerStatement =
  "RATVIC publishes concept projects and product demonstrations as engineering work, clearly labelled. We do not publish client names, logos, awards or performance figures without written permission, and we do not claim vendor partnerships.";
