import type { WorkflowStep } from "@ratvic/ui";

/** The reconciliation pipeline, shared with the public site so both describe one process. */
export const reconciliation: WorkflowStep[] = [
  {
    id: "po",
    label: "ERP record",
    short: "Purchase order",
    detail: "The approved PO is the source of truth for quantities, unit prices, tax and tolerance.",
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
    detail: "Invoices arrive by upload, email or API. Duplicates are detected before extraction runs.",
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
    detail: "A layout-aware model extracts fields with per-field confidence and a page location for provenance.",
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
    detail: "Deterministic Java compares invoice lines to PO and receipt lines using your configured tolerances.",
    output: [
      { label: "Engine", value: "Java, tested" },
      { label: "Tolerance", value: "Versioned" },
      { label: "Model calls", value: "Zero" },
    ],
  },
  {
    id: "exception",
    label: "Routing",
    short: "Exceptions",
    detail: "Anything outside tolerance becomes an exception with a reason code, evidence and an owner.",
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
    detail: "Approvers see the document, extracted fields, variance and the rule that fired. Approval is recorded server-side.",
    output: [
      { label: "Gate", value: "Mandatory" },
      { label: "SoD", value: "Enforced" },
      { label: "Payment", value: "Not automated" },
    ],
  },
];
