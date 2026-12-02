import type { AssetKey } from "./assets.generated";

export type CaseStudy = {
  slug: string;
  title: string;
  category: string;
  industry: string;
  status: "Concept Project" | "Product Demonstration";
  year: string;
  image: AssetKey;
  summary: string;
  problem: string[];
  solution: string[];
  technology: string[];
  outcome: { headline: string; body: string[]; measured: boolean };
  limitations: string[];
};

/**
 * Every record here is engineering work built by RATVIC — a concept project or
 * a product demonstration. No client name, logo, award or performance figure is
 * published without written permission, so none appears here.
 */
export const caseStudies: CaseStudy[] = [
  {
    slug: "three-way-match-concept",
    title: "A three-way match that can explain itself",
    category: "Document intelligence",
    industry: "Manufacturing",
    status: "Concept Project",
    year: "2026",
    image: "manufacturing-operations",
    summary:
      "A reference implementation of purchase order, goods receipt and invoice reconciliation built on a deterministic matching engine with AI-assisted extraction.",
    problem: [
      "In a mid-sized plant, the three-way match is done in spreadsheets because the ERP's tolerance configuration cannot express the vendor-specific rules procurement actually agreed.",
      "When a line does not match, the reason lives in an email thread. By the time finance asks why a payment is blocked, the evidence has to be reconstructed by hand.",
    ],
    solution: [
      "Documents are ingested, classified and extracted into a typed schema with per-field confidence and page provenance.",
      "A deterministic matching engine compares invoice lines to PO and receipt lines, applying tolerance rules configured per vendor and material class. Every variance carries a reason code.",
      "Exceptions become tasks with an owner and an ageing clock. Approvals are role-based, amount-banded and recorded with the rule version that fired.",
      "An evidence pack exports the document set, extracted fields, match result and approval trail for a single invoice.",
    ],
    technology: ["React + TypeScript", "Spring Boot 3 / Java 21", "PostgreSQL with row-level security", "Flyway", "Spring AI", "Redis", "Docker"],
    outcome: {
      headline: "Design targets, not measured client results",
      body: [
        "This is a concept project: it exists to prove the architecture and the workflow, not to report performance for a client.",
        "The design targets are a touchless rate above 70% on clean documents, every exception carrying a machine-readable reason code, and a complete audit trail for every approval. Those targets are hypotheses until measured on a real document corpus.",
      ],
      measured: false,
    },
    limitations: [
      "Evaluated against a synthetic document corpus, not a production archive.",
      "ERP write-back implemented against a reference adapter, not a live SAP or Oracle instance.",
      "No client deployment; no performance figures are claimed.",
    ],
  },
  {
    slug: "export-document-set-validation",
    title: "Fifteen documents, one shipment, checked before the port",
    category: "Cross-document validation",
    industry: "Export & Supply Chain",
    status: "Concept Project",
    year: "2026",
    image: "supply-chain-port",
    summary:
      "A validation engine that extracts every document in a shipment and checks agreement on quantity, description, value and parties before filing.",
    problem: [
      "A single export shipment can carry fifteen documents that must agree with each other. Discrepancies are usually found by the customs broker, at the port, after the container has already left the yard.",
      "Each party — CHA, forwarder, bank, buyer — holds part of the truth, and nothing reconciles the parts automatically.",
    ],
    solution: [
      "A shipment record groups every document belonging to one consignment.",
      "Extraction produces a typed record per document; a cross-document rule set compares quantity, description, HS code, value and party names across the set.",
      "A discrepancy report lists each mismatch with the two source documents, the conflicting values and the party responsible for correcting it.",
      "Where a letter of credit applies, its presentation conditions are encoded as additional rules and checked against the same extracted set.",
    ],
    technology: ["Spring Boot / Java 21", "PostgreSQL", "Object storage with immutable originals", "Spring AI extraction", "React workspace"],
    outcome: {
      headline: "A concept build, with the rule catalogue as the real deliverable",
      body: [
        "The engineering value here is the rule catalogue: which fields must agree across which document pairs, and what a legitimate difference looks like.",
        "No client shipment data was used and no cycle-time improvement is claimed.",
      ],
      measured: false,
    },
    limitations: [
      "Rule catalogue covers road, sea and air export documents; not yet validated against every regional format.",
      "Letter of credit rule encoding is a prototype, not a substitute for bank review.",
    ],
  },
  {
    slug: "governed-agent-workspace",
    title: "What a governed agent workspace actually looks like",
    category: "AI governance",
    industry: "Financial operations",
    status: "Product Demonstration",
    year: "2026",
    image: "data-center",
    summary:
      "A working demonstration of agent configuration, tool allowlists, evaluation runs, audit trails and emergency disable — the controls, not the chatbot.",
    problem: [
      "Most agent demos show a chat window. Operations leaders need to see the controls: what the agent may touch, what it did, who owns it and how to stop it.",
      "Without that, an agent stays in a pilot forever.",
    ],
    solution: [
      "Agents are configured with a role, a tool allowlist, a confidence threshold and a named human owner.",
      "Every run is recorded with the prompt, tool calls, response, latency, cost and the model version.",
      "Evaluation runs compare an agent version against a labelled dataset and report accuracy per field, with regression alerts on drift.",
      "Disable exists at agent, organisation and platform level, each requiring a recorded reason and leaving an audit entry.",
    ],
    technology: ["Spring AI", "Spring Security", "PostgreSQL", "Redis", "OpenTelemetry", "React + TanStack Query"],
    outcome: {
      headline: "A demonstration of control surfaces",
      body: [
        "This is a product demonstration of the governance layer. It shows the screens and the enforcement points, not measured agent performance.",
        "The claim we are willing to make is architectural: no agent in this platform can take a financial action, and every action it does take is attributable.",
      ],
      measured: false,
    },
    limitations: ["Demonstration environment with synthetic runs.", "Evaluation datasets are illustrative, not client data."],
  },
];

export const getCaseStudy = (slug: string) => caseStudies.find((c) => c.slug === slug);
