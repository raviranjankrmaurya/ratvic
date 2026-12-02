import type { AssetKey } from "./assets.generated";
import type { WorkflowStep } from "@ratvic/ui";

export type Solution = {
  slug: string;
  title: string;
  eyebrow: string;
  tagline: string;
  summary: string;
  image: AssetKey;
  problem: string[];
  howItWorks: string[];
  steps: WorkflowStep[];
  features: Array<{ title: string; body: string }>;
  rules: Array<{ label: string; value: string }>;
  guardrails: string[];
  faqs: Array<{ question: string; answer: string }>;
};

export const reconciliation: Solution = {
  slug: "invoice-po-reconciliation",
  title: "Invoice & Purchase Order Reconciliation",
  eyebrow: "Flagship solution",
  tagline: "Match, explain, route, approve — with a trail that survives an audit.",
  summary:
    "AI reads the documents. Deterministic Java decides whether they agree. People approve what the rules cannot settle. Nothing is paid automatically.",
  image: "finance-operations",
  problem: [
    "A three-way match between purchase order, goods receipt and invoice is arithmetic, but the inputs arrive as documents: PDFs from vendors, scans from the gate, photographs from a phone. So the arithmetic gets done by people, at month-end, under time pressure.",
    "The cost is not only the hours. It is the payment held because nobody can confirm the quantity, the discount lost because the invoice sat in a queue, and the audit finding that nobody can reconstruct six months later.",
    "Generic AI tools make this worse: they produce a confident number with no provenance. Finance teams cannot post to a ledger on confidence.",
  ],
  howItWorks: [
    "Documents are ingested, classified and extracted into typed fields. Each field carries a confidence score and a page location, so every number can be traced back to a pixel on a page.",
    "A deterministic matching engine compares the extracted invoice against the purchase order and the goods receipt line by line, applying the tolerance rules configured for that vendor and category. The engine is ordinary, tested Java. It never calls a language model.",
    "Where the rules cannot decide — a quantity difference beyond tolerance, a missing receipt, a new vendor — the item becomes an exception with a reason code, an owner and an ageing clock.",
    "Approvals are role-based and amount-banded, validated on the server. The approval is recorded with the rule version, the evidence and the approver. Payment release stays outside the automation boundary.",
  ],
  steps: [
    {
      id: "po",
      label: "ERP record",
      short: "Purchase order",
      detail: "The approved PO is the source of truth for what was ordered: quantities, unit prices, tax treatment and agreed tolerances.",
      output: [
        { label: "Source", value: "ERP sync" },
        { label: "Records", value: "Header + lines" },
        { label: "Validated", value: "Vendor master" },
      ],
    },
    {
      id: "invoice",
      label: "Intake",
      short: "Invoice",
      detail: "Invoices arrive by upload, email or API. Duplicates are detected on vendor, number, amount and date before any extraction runs.",
      output: [
        { label: "Formats", value: "PDF, scan, image" },
        { label: "Duplicate check", value: "Fingerprint" },
        { label: "Stored", value: "Immutable original" },
      ],
    },
    {
      id: "extract",
      label: "Extraction",
      short: "Extraction",
      detail: "A layout-aware model extracts header fields and line items with per-field confidence and a bounding box for provenance.",
      output: [
        { label: "Fields", value: "18 typed" },
        { label: "Confidence", value: "Per field" },
        { label: "Arithmetic", value: "Recomputed" },
      ],
    },
    {
      id: "match",
      label: "Engine",
      short: "Matching",
      detail: "Deterministic Java compares invoice lines to PO and receipt lines: quantity, unit price, tax, total. Tolerances come from configuration, not from a prompt.",
      output: [
        { label: "Engine", value: "Java, tested" },
        { label: "Tolerance", value: "Per vendor" },
        { label: "Model calls", value: "Zero" },
      ],
    },
    {
      id: "exception",
      label: "Routing",
      short: "Exceptions",
      detail: "Anything outside tolerance becomes an exception with a reason code, the specific lines involved and the evidence attached.",
      output: [
        { label: "Reason codes", value: "9 types" },
        { label: "Owner", value: "Assigned" },
        { label: "Ageing", value: "Tracked" },
      ],
    },
    {
      id: "approval",
      label: "Gate",
      short: "Approval",
      detail: "Approvers see the document, the extracted fields, the variance and the rule that fired. Approval is recorded server-side with role, timestamp and rule version.",
      output: [
        { label: "Gate", value: "Mandatory" },
        { label: "SoD", value: "Enforced" },
        { label: "Payment", value: "Not automated" },
      ],
    },
  ],
  features: [
    { title: "Line-level matching", body: "Not just header totals: every line is matched, with partial and split-line handling for real invoices." },
    { title: "Configurable tolerances", body: "Price and quantity tolerances by vendor, category or contract, versioned so history stays explainable." },
    { title: "Reason codes", body: "Price variance, quantity variance, missing receipt, duplicate, tax mismatch, vendor unknown and more." },
    { title: "Exception workspace", body: "Filter by reason, age, vendor or value; assign, comment, resolve, with full history." },
    { title: "Approval matrix", body: "Amount bands and roles, delegation with expiry, and segregation of duties checks on every action." },
    { title: "Evidence pack", body: "One click to export the document set, extracted fields, match result and approval trail for an auditor." },
  ],
  rules: [
    { label: "Arithmetic", value: "Deterministic Java" },
    { label: "AI role", value: "Extraction + explanation" },
    { label: "Auto-release payment", value: "Never" },
    { label: "Approval", value: "Server-validated" },
  ],
  guardrails: [
    "Financial totals are recomputed in code from line items; a model's arithmetic is never trusted.",
    "Every automated decision stores the rule version that produced it.",
    "Uncertain extractions are routed to review, not guessed.",
    "Approvals require a role, a permission check and, above threshold, a second approver.",
    "No payment instruction is generated by the platform.",
  ],
  faqs: [
    {
      question: "Is this an AI product?",
      answer:
        "It uses AI where AI is genuinely better — reading messy documents — and deterministic code everywhere money is calculated. The matching engine is conventional, tested Java on purpose.",
    },
    {
      question: "What does onboarding involve?",
      answer:
        "A sample of your real documents, your tolerance policy and your approval matrix. We measure extraction accuracy on that sample before thresholds are set.",
    },
    {
      question: "Can it write back to our ERP?",
      answer:
        "Yes, through the ERP's API with idempotent writes and a reconciliation job that proves the two systems agree after each cycle.",
    },
    {
      question: "What happens to a low-confidence invoice?",
      answer: "It goes to a review queue with the document open at the relevant page and the candidate values highlighted for correction.",
    },
  ],
};

export const solutions = [reconciliation];
