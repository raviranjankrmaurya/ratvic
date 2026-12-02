import {
  Bot,
  Workflow,
  Plug,
  Code2,
  FileSearch,
  ShieldCheck,
  type LucideIcon,
} from "lucide-react";
import type { AssetKey } from "./assets.generated";

export type Service = {
  slug: string;
  title: string;
  navLabel: string;
  tagline: string;
  summary: string;
  intro: string[];
  icon: LucideIcon;
  image: AssetKey;
  capabilities: Array<{ title: string; body: string }>;
  approach: Array<{ step: string; title: string; body: string }>;
  deliverables: string[];
  guardrails: string[];
  stack: string[];
  faqs: Array<{ question: string; answer: string }>;
  industries: string[];
  related: string[];
};

export const services: Service[] = [
  {
    slug: "ai-agent-development",
    title: "AI Agent Development",
    navLabel: "AI Agent Development",
    tagline: "Agents with a job description, a tool allowlist and a supervisor.",
    summary:
      "We build narrow, auditable agents that do one operational job well — reading a document, triaging a ticket, drafting a reconciliation note — with the tools, permissions and escalation paths written down before the first prompt.",
    intro: [
      "An agent that can call anything can break anything. Our agents are scoped to a single responsibility, a fixed set of tools and an explicit approval boundary. Everything else escalates to a person.",
      "We treat an agent like a new hire on probation: it gets a defined role, a limited toolset, a reviewer, a measurable accuracy target and a switch that turns it off. That framing is what makes agents deployable in a regulated operations team rather than a demo.",
    ],
    icon: Bot,
    image: "data-center-servers",
    capabilities: [
      { title: "Task-scoped agent design", body: "One responsibility per agent, with typed inputs and outputs so downstream systems never parse prose." },
      { title: "Tool allowlists", body: "Each agent can reach only the functions, endpoints and records its role requires. Everything else returns a permission error, not a guess." },
      { title: "Retrieval over your documents", body: "Grounded answers over approved corpora with citations back to the source record." },
      { title: "Evaluation harnesses", body: "Golden datasets, regression runs and accuracy thresholds agreed before launch, not after." },
      { title: "Human escalation", body: "Confidence thresholds and business rules decide when a person takes over. Uncertain work never silently completes." },
      { title: "Full traceability", body: "Every prompt, tool call, response and decision is logged against the organisation, user and record." },
    ],
    approach: [
      { step: "01", title: "Job definition", body: "We write the agent's role, decision rights, failure modes and escalation rules with the team that owns the process." },
      { step: "02", title: "Data and tool mapping", body: "We inventory the records the agent may read and the actions it may take, then restrict both in code." },
      { step: "03", title: "Build and evaluate", body: "Prompt, tools and guardrails are built against a labelled sample; accuracy is measured per field, not as one vanity score." },
      { step: "04", title: "Shadow run", body: "The agent runs beside the existing process, output compared to human decisions before it is trusted with work." },
      { step: "05", title: "Operate and tune", body: "Drift monitoring, review queues and versioned prompt changes with rollback." },
    ],
    deliverables: [
      "Agent specification: role, tools, permissions, escalation rules",
      "Evaluation dataset and measured accuracy report",
      "Versioned prompt and tool configuration",
      "Audit log schema and retention policy",
      "Runbook covering disable, rollback and incident response",
    ],
    guardrails: [
      "No agent may release a payment, approve an invoice or sign a contract.",
      "Write actions require an explicit allowlist entry and a named human owner.",
      "Prompt-injection defences on every document and email the agent reads.",
      "Emergency disable at agent, organisation and platform level.",
    ],
    stack: ["Spring AI", "Java 21", "PostgreSQL", "Redis", "Object storage", "OpenAPI"],
    faqs: [
      {
        question: "Which models do you use?",
        answer:
          "Model choice follows the task. We keep the model behind an internal interface so a cheaper, faster or self-hosted model can replace it without rewriting the workflow — and so a provider outage degrades gracefully.",
      },
      {
        question: "How do you stop an agent doing something expensive?",
        answer:
          "Three layers: the tool allowlist in code, the permission check in the API, and the approval gate in the workflow. A financial action also requires a deterministic rule check that never calls a model.",
      },
      {
        question: "Can we run agents on our own infrastructure?",
        answer:
          "Yes. The platform is containerised and the model layer is pluggable, so inference can stay inside your network where data residency requires it.",
      },
    ],
    industries: ["manufacturing", "export-supply-chain", "financial-operations", "professional-services"],
    related: ["document-intelligence", "ai-governance-operations"],
  },
  {
    slug: "business-process-automation",
    title: "Business Process Automation",
    navLabel: "Business Process Automation",
    tagline: "Deterministic workflows, with intelligence where it earns its place.",
    summary:
      "We map a process, remove the steps that exist only because software never talked to software, and automate the rest with clear checkpoints. Rules stay in code; models handle the ambiguous edges.",
    intro: [
      "Most automation projects fail for the same reason: they automate a process nobody has described. We start with the exception paths, because that is where operations teams actually spend their week.",
      "The result is a workflow engine that is boring on purpose — idempotent, retryable, observable — with AI used for reading, classifying and explaining, never for arithmetic or permission decisions.",
    ],
    icon: Workflow,
    image: "industrial-complex",
    capabilities: [
      { title: "Process discovery", body: "Time-and-motion analysis of the current path, including rework loops and approval queues." },
      { title: "Workflow orchestration", body: "Durable, retryable steps with idempotency keys so a failed integration never duplicates a transaction." },
      { title: "Rules engines", body: "Tolerance, routing and approval rules expressed as tested Java logic, versioned and auditable." },
      { title: "Approval workflows", body: "Role-based, amount-banded approval chains with delegation and expiry." },
      { title: "Exception management", body: "Every unmatched item has an owner, a reason code and an ageing clock." },
      { title: "Operational reporting", body: "Throughput, cycle time, exception rate and touchless rate reported from the same tables the workflow writes to." },
    ],
    approach: [
      { step: "01", title: "Baseline", body: "We measure the current cycle time and error rate, so the improvement can be proven later rather than asserted." },
      { step: "02", title: "Design the exception model", body: "Reason codes, tolerances and escalation rules agreed before build." },
      { step: "03", title: "Automate the core path", body: "Deterministic steps first; AI only where unstructured input blocks the flow." },
      { step: "04", title: "Run in parallel", body: "New workflow runs beside the old one until reconciled output matches." },
      { step: "05", title: "Hand over", body: "Runbooks, alerting and a change process the operations team owns." },
    ],
    deliverables: [
      "Process map with cycle times and exception taxonomy",
      "Workflow implementation with retry and idempotency guarantees",
      "Rules and tolerance configuration",
      "Approval matrix and delegation policy",
      "Operational dashboard and alert thresholds",
    ],
    guardrails: [
      "Financial totals are computed in deterministic code and reconciled against source documents.",
      "Approval steps cannot be bypassed by the automation path.",
      "Every automated decision records the rule version that produced it.",
    ],
    stack: ["Spring Boot", "Spring Data JPA", "PostgreSQL", "Redis", "Flyway", "Docker"],
    faqs: [
      {
        question: "Do we need to replace our ERP?",
        answer:
          "No. The usual pattern is to keep the ERP as the system of record and add an orchestration layer that reads and writes through its APIs, with a reconciliation job proving the two agree.",
      },
      {
        question: "What if a step fails halfway?",
        answer:
          "Workflow steps are durable and idempotent. A retry resumes from the last committed step, and a duplicate-safe key prevents double posting.",
      },
    ],
    industries: ["manufacturing", "export-supply-chain", "financial-operations", "logistics"],
    related: ["ai-integration", "document-intelligence"],
  },
  {
    slug: "ai-integration",
    title: "AI Integration",
    navLabel: "AI Integration",
    tagline: "Models connected to the systems that already run your business.",
    summary:
      "We integrate AI into ERP, finance, CRM and messaging systems without a rip-and-replace. Typed contracts, retries, rate limits and fallbacks — so intelligence arrives as infrastructure, not an experiment.",
    intro: [
      "An AI feature is only as good as the plumbing behind it. Most of the work is not the model call: it is authentication, schema mapping, idempotency, back-pressure and what happens when the provider returns a 429 at month-end.",
      "We build that plumbing once, as a shared integration layer, and reuse it across workflows. Each integration ships with a health check, a circuit breaker and a documented failure mode.",
    ],
    icon: Plug,
    image: "data-center",
    capabilities: [
      { title: "ERP and finance connectors", body: "Purchase orders, vendor masters, ledgers and payment terms mapped to typed contracts." },
      { title: "CRM and messaging", body: "Leads, deals and customer context, plus email and chat channels with consent records." },
      { title: "Document pipelines", body: "Ingest, OCR, extract, validate, and store with immutable audit metadata." },
      { title: "Model gateway", body: "One internal interface across providers, with routing, cost ceilings, retries and cached results." },
      { title: "Event and webhook design", body: "Signed webhooks, replay protection and dead-letter queues with operator visibility." },
      { title: "Observability", body: "Traces, latency budgets and cost per workflow, exported to your monitoring stack." },
    ],
    approach: [
      { step: "01", title: "Integration inventory", body: "Every system, credential owner, rate limit and data contract written down." },
      { step: "02", title: "Contract-first build", body: "OpenAPI schemas and generated clients so both sides agree before code is written." },
      { step: "03", title: "Failure design", body: "Timeouts, retries, circuit breakers and dead-letter handling specified per integration." },
      { step: "04", title: "Load and chaos checks", body: "Month-end volume simulated before go-live, not discovered during it." },
    ],
    deliverables: [
      "Integration architecture and data-flow diagram",
      "Typed API contracts with generated clients",
      "Credential and secret management design",
      "Health checks, alerting and runbooks per integration",
    ],
    guardrails: [
      "Secrets stay server-side, injected at runtime, never in frontend bundles.",
      "Every external call is rate-limited and attributed to an organisation.",
      "Third-party failures degrade to a queued state, never to silent data loss.",
    ],
    stack: ["Spring Boot", "Spring Security", "OpenAPI", "PostgreSQL", "Redis", "Resend"],
    faqs: [
      {
        question: "Can you work with an old on-premise ERP?",
        answer:
          "Usually yes. Where no API exists we use a scheduled extract-and-reconcile pattern with checksums, rather than screen-scraping that breaks silently.",
      },
      {
        question: "What about data leaving our network?",
        answer:
          "Data minimisation first: only the fields a task needs are sent. Where policy requires it, inference runs against a self-hosted model inside your network.",
      },
    ],
    industries: ["manufacturing", "export-supply-chain", "logistics", "professional-services"],
    related: ["business-process-automation", "ai-governance-operations"],
  },
  {
    slug: "software-engineering",
    title: "Software Engineering",
    navLabel: "Software Engineering",
    tagline: "Product engineering that survives its second year.",
    summary:
      "Web applications, internal platforms and APIs built with typed boundaries, tests that matter and documentation a new engineer can follow. The unglamorous work that keeps systems alive.",
    intro: [
      "We build the software around the intelligence: the customer application, the admin console, the internal tools, the API layer. Clean modules, real tests, no giant files, no cleverness that only the author understands.",
      "Accessibility, performance and observability are part of the definition of done, not a later phase that never arrives.",
    ],
    icon: Code2,
    image: "software-engineering",
    capabilities: [
      { title: "Product and platform engineering", body: "React and TypeScript front ends, Java services, shared design systems and typed API clients." },
      { title: "Design systems", body: "One component library and one token set across every surface, so the product looks like one product." },
      { title: "API design", body: "Resource-oriented REST with OpenAPI contracts, pagination, filtering and consistent error envelopes." },
      { title: "Data modelling", body: "Normalised schemas, migrations under version control, and tenant isolation enforced at the database." },
      { title: "Testing", body: "Unit tests for rules, integration tests for APIs, end-to-end tests for the journeys that carry money." },
      { title: "Delivery engineering", body: "Docker, CI pipelines, environment configuration and rollback plans." },
    ],
    approach: [
      { step: "01", title: "Architecture review", body: "Modules, boundaries and the smallest number of moving parts that meets the requirement." },
      { step: "02", title: "Walking skeleton", body: "One vertical slice through every layer, deployed early, so integration risk surfaces on day one." },
      { step: "03", title: "Iterate in slices", body: "Each slice ships with tests, states and documentation." },
      { step: "04", title: "Harden", body: "Performance budgets, accessibility audit, security review, observability." },
    ],
    deliverables: [
      "Repository with documented module boundaries",
      "Test suites and CI configuration",
      "OpenAPI specification and generated clients",
      "Deployment and rollback runbooks",
    ],
    guardrails: [
      "No secrets in client bundles; configuration comes from the environment.",
      "Every screen implements loading, empty, error and permission-denied states.",
      "Accessibility checks are part of the pull request, not a quarterly audit.",
    ],
    stack: ["React", "TypeScript", "Vite", "Tailwind CSS", "Spring Boot", "PostgreSQL", "Docker", "GitHub Actions"],
    faqs: [
      {
        question: "Do you take over existing codebases?",
        answer:
          "Yes, and we start with an audit: what works, what is load-bearing, what is dead. We preserve useful work and replace only what is blocking delivery.",
      },
      {
        question: "Who owns the code?",
        answer: "You do. Source, infrastructure and documentation are handed over in your repository with your licence and your pipeline.",
      },
    ],
    industries: ["manufacturing", "financial-operations", "professional-services"],
    related: ["ai-integration", "business-process-automation"],
  },
  {
    slug: "document-intelligence",
    title: "Document Intelligence",
    navLabel: "Document Intelligence",
    tagline: "Turn operational paperwork into structured, verifiable records.",
    summary:
      "Invoices, purchase orders, bills of lading, packing lists and contracts — extracted into typed fields, validated against business rules and reconciled against the systems that should already know the answer.",
    intro: [
      "Extraction is the easy half. The hard half is knowing when the extraction is wrong, and what the process should do about it. Every field we extract carries a confidence score, a source location and a validation rule.",
      "Uncertainty is routed, not guessed. A field below threshold becomes a review task with the document open at the right page and the candidate value highlighted.",
    ],
    icon: FileSearch,
    image: "finance-operations",
    capabilities: [
      { title: "Layout-aware extraction", body: "Header fields, line items, taxes and totals, with page and bounding-box provenance." },
      { title: "Per-field confidence", body: "Thresholds per field type, tuned against your documents rather than a vendor benchmark." },
      { title: "Validation rules", body: "Arithmetic checks (line totals, tax, grand total), date logic, vendor master lookups, duplicate detection." },
      { title: "Classification", body: "Route a mixed inbox into invoice, credit note, PO, delivery note or contract before extraction runs." },
      { title: "Multi-format intake", body: "Native PDFs, scans, photographs and email attachments, with quality checks on upload." },
      { title: "Review workspace", body: "Side-by-side document and fields, keyboard-first correction, every change attributed." },
    ],
    approach: [
      { step: "01", title: "Corpus audit", body: "Sample the real documents, including the ugly ones, and count the failure modes." },
      { step: "02", title: "Schema design", body: "A typed document schema per type, with required fields and validation rules." },
      { step: "03", title: "Extract and measure", body: "Field-level accuracy measured against a labelled set before thresholds are set." },
      { step: "04", title: "Wire into the process", body: "Extraction output feeds matching, approvals and the audit trail." },
    ],
    deliverables: [
      "Document schema and validation rule catalogue",
      "Field-level accuracy report on your sample",
      "Review workspace with provenance highlighting",
      "Duplicate and fraud-signal checks",
    ],
    guardrails: [
      "Extracted values never post to a ledger without rule validation and human approval where required.",
      "Original documents are stored immutably; corrections are recorded as new versions.",
      "PII is minimised before any external model call.",
    ],
    stack: ["Spring AI", "Object storage", "PostgreSQL", "OCR pipeline", "Java 21"],
    faqs: [
      {
        question: "How accurate is extraction?",
        answer:
          "It depends on document quality, so we measure instead of promising. We label a sample from your archive, report per-field accuracy, then set thresholds that route the remainder to review.",
      },
      {
        question: "Do you handle handwritten documents?",
        answer:
          "Partially. Printed fields on scanned paper extract reliably; handwriting is flagged for review by default rather than trusted.",
      },
    ],
    industries: ["manufacturing", "export-supply-chain", "financial-operations", "logistics"],
    related: ["ai-agent-development", "business-process-automation"],
  },
  {
    slug: "ai-governance-operations",
    title: "AI Governance & Operations",
    navLabel: "AI Governance & Operations",
    tagline: "The controls that make automation defensible in an audit.",
    summary:
      "Policies, permissions, evaluations, monitoring and emergency controls — the operating layer that lets a business say yes to AI without losing the ability to explain what it did.",
    intro: [
      "Governance is not a document at the end of a project. It is the permission model, the approval gate, the audit log, the evaluation suite and the person whose name is on the agent.",
      "We build those controls into the platform from the first migration, so the answer to 'what did the system do, and who approved it?' is a query, not an investigation.",
    ],
    icon: ShieldCheck,
    image: "data-center",
    capabilities: [
      { title: "Role-based access control", body: "Organisation-scoped roles for owner, admin, approver, analyst and viewer, enforced server-side on every route." },
      { title: "Tenant isolation", body: "Organisation id on every row, tenant-scoped queries and PostgreSQL row-level security as a second line." },
      { title: "Audit trails", body: "Append-only records for logins, approvals, configuration changes, agent runs and exports." },
      { title: "Evaluation and monitoring", body: "Scheduled evaluation runs, drift alerts and quality dashboards per agent version." },
      { title: "Prompt-injection defences", body: "Untrusted content is quarantined, instructions in documents are ignored, and tool calls are validated against a schema." },
      { title: "Emergency controls", body: "Kill switches per agent, per organisation and platform-wide, with a recorded reason and a named operator." },
    ],
    approach: [
      { step: "01", title: "Control mapping", body: "Map your obligations and internal policy to concrete technical controls." },
      { step: "02", title: "Implement in the platform", body: "RBAC, tenancy, audit and approval gates built into the data model." },
      { step: "03", title: "Prove it", body: "Tests that attempt cross-tenant access and privilege escalation, run in CI." },
      { step: "04", title: "Operate it", body: "Review cadence, incident playbook and a quarterly control report." },
    ],
    deliverables: [
      "Control catalogue mapped to implementation",
      "RBAC matrix and approval policy",
      "Audit log schema and retention policy",
      "Incident and disable playbook",
      "Tenant-isolation test suite",
    ],
    guardrails: [
      "No customer data crosses organisation boundaries; isolation is tested, not assumed.",
      "Financial actions require deterministic validation plus human approval.",
      "Every agent has a named owner and a documented disable procedure.",
    ],
    stack: ["Spring Security", "PostgreSQL RLS", "Flyway", "Redis", "OpenTelemetry"],
    faqs: [
      {
        question: "Are you compliant with a specific standard?",
        answer:
          "We implement controls that map to common expectations — access control, audit logging, data isolation, change management — and support your assessment. We do not claim a certification we have not been audited for.",
      },
      {
        question: "What happens if an agent misbehaves?",
        answer:
          "It is disabled at the narrowest level that stops the harm, the affected runs are identified from the audit log, and the incident is recorded with an owner and a corrective action.",
      },
    ],
    industries: ["financial-operations", "manufacturing", "professional-services", "logistics"],
    related: ["ai-agent-development", "ai-integration"],
  },
];

export const getService = (slug: string) => services.find((s) => s.slug === slug);
