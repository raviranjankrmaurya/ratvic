import type { AssetKey } from "./assets.generated";

export type Industry = {
  slug: string;
  title: string;
  short: string;
  summary: string;
  image: AssetKey;
  intro: string[];
  pressures: Array<{ title: string; body: string }>;
  workflows: Array<{ title: string; body: string }>;
  systems: string[];
  outcomes: string[];
  relatedServices: string[];
};

export const industries: Industry[] = [
  {
    slug: "manufacturing",
    title: "Manufacturing",
    short: "Production, procurement and plant operations",
    summary:
      "Purchase orders, GRNs, vendor invoices and plant reports arrive as documents and leave as delays. We connect procurement to production so exceptions surface on the day they happen.",
    image: "manufacturing-operations",
    intro: [
      "In a plant, the paperwork is not administrative overhead — it is the evidence that material moved. When the three-way match between purchase order, goods receipt and invoice breaks, the cost lands in a blocked payment, a disputed delivery or a production line waiting for a part.",
      "We work on the reconciliation layer between procurement, stores and finance: extracting from documents, matching against the ERP, and routing only the genuine differences to a person who can resolve them.",
    ],
    pressures: [
      { title: "Three-way match at volume", body: "Hundreds of line items per cycle, with tolerance rules that differ by vendor and material class." },
      { title: "Document quality", body: "Scanned delivery notes, phone photographs from the gate and vendor PDFs that disagree with each other." },
      { title: "Month-end compression", body: "Everything arrives in the last five days, and every exception needs a person at once." },
      { title: "Audit evidence", body: "Procurement decisions must be explainable months later, including who approved what and on which rule." },
    ],
    workflows: [
      { title: "Purchase order to invoice reconciliation", body: "Automated extraction, deterministic matching against PO and GRN, exception routing with reason codes." },
      { title: "Vendor master hygiene", body: "Duplicate and dormant vendor detection, bank detail change verification, GSTIN validation." },
      { title: "Plant report consolidation", body: "Daily production and downtime reports normalised into one operational dataset." },
      { title: "Procurement exception desk", body: "Ageing, ownership and escalation for every unmatched line, visible to both procurement and finance." },
    ],
    systems: ["SAP", "Oracle ERP", "Tally", "Zoho Books", "Custom MES", "Email and shared drives"],
    outcomes: [
      "Fewer blocked vendor payments at month-end",
      "A documented reason for every exception, not a queue",
      "Cycle time measured before and after, from the same tables",
    ],
    relatedServices: ["document-intelligence", "business-process-automation", "ai-governance-operations"],
  },
  {
    slug: "export-supply-chain",
    title: "Export & Supply Chain",
    short: "Document-heavy cross-border trade",
    summary:
      "A single shipment can carry fifteen documents that must agree with each other. We check them against each other automatically, before the container reaches the port.",
    image: "supply-chain-port",
    intro: [
      "Export operations run on consistency: the commercial invoice, packing list, bill of lading, shipping bill and letter of credit must describe the same goods, in the same quantities, with the same values. One mismatch and the shipment stops — or the payment does.",
      "Our work sits in the gap between those documents and the systems of record, checking cross-document consistency with rules and surfacing only the disagreements.",
    ],
    pressures: [
      { title: "Cross-document consistency", body: "Quantities, descriptions, HS codes and values that must match across five or more documents." },
      { title: "Letter of credit conditions", body: "Strict presentation rules where a discrepancy can delay payment for weeks." },
      { title: "Multi-party coordination", body: "CHA, freight forwarder, bank and buyer each hold part of the truth." },
      { title: "Time pressure", body: "A vessel does not wait for a corrected packing list." },
    ],
    workflows: [
      { title: "Shipping document set validation", body: "Extract every document in a shipment and check agreement on quantity, description, value and parties." },
      { title: "Invoice and PO reconciliation", body: "Match the commercial invoice to the purchase order and the payment terms agreed with the buyer." },
      { title: "Discrepancy reporting", body: "A per-shipment report listing each mismatch, its source documents and the party who must correct it." },
      { title: "Freight cost reconciliation", body: "Compare forwarder invoices to quoted rates and contracted surcharges." },
    ],
    systems: ["Icegate / shipping bill exports", "SAP", "Freight forwarder portals", "Bank LC platforms", "Email"],
    outcomes: [
      "Discrepancies found before documentation is filed",
      "One consistent record per shipment across parties",
      "A defensible trail for bank and customs queries",
    ],
    relatedServices: ["document-intelligence", "ai-agent-development", "ai-integration"],
  },
  {
    slug: "financial-operations",
    title: "Financial Operations",
    short: "AP, AR, controls and reconciliation",
    summary:
      "Accounts payable is where automation meets accountability. We keep the arithmetic deterministic, the approvals human and the evidence complete.",
    image: "finance-operations",
    intro: [
      "Finance teams do not need a system that is clever. They need one that is correct, and that can prove it was correct. That distinction drives every design decision we make in this domain.",
      "We automate the reading, matching and routing, and leave the judgement — and the release of funds — with a person who has the authority to make it.",
    ],
    pressures: [
      { title: "Duplicate and near-duplicate invoices", body: "The same invoice arriving twice, once by email and once through a portal, with a different reference." },
      { title: "Tolerance policy", body: "Price and quantity tolerances that differ by category, vendor and contract." },
      { title: "Segregation of duties", body: "The person who can create a vendor must not be the person who can approve its payment." },
      { title: "Evidence for auditors", body: "Who approved, on what evidence, under which rule version." },
    ],
    workflows: [
      { title: "Invoice to PO matching", body: "Deterministic line-level matching with configurable tolerances and explicit reason codes for every variance." },
      { title: "Duplicate detection", body: "Vendor, invoice number, amount and date fingerprinting, plus fuzzy similarity for altered references." },
      { title: "Approval routing", body: "Amount-banded, role-based approval chains with delegation and expiry, validated server-side." },
      { title: "Vendor change control", body: "Bank detail changes require verification and dual approval before any payment run." },
    ],
    systems: ["SAP FI", "Oracle Financials", "Tally", "Zoho Books", "Bank payment files", "Excel"],
    outcomes: [
      "Touchless rate measured per cycle, not estimated",
      "No payment released by an automated process",
      "Audit queries answered from the log, not from memory",
    ],
    relatedServices: ["business-process-automation", "document-intelligence", "ai-governance-operations"],
  },
  {
    slug: "logistics",
    title: "Logistics",
    short: "Freight documentation and exception handling",
    summary:
      "Freight moves on paper and gets paid on proof. We digitise the proof, reconcile the charges and keep the exception list short.",
    image: "logistics-road",
    intro: [
      "Logistics economics are decided by exceptions: a detention charge nobody disputed, a proof of delivery that never arrived, a fuel surcharge applied at the wrong rate.",
      "We extract from the documents that prove what happened, match them against the contract and the booking, and route only the disputed items to a person.",
    ],
    pressures: [
      { title: "Proof of delivery", body: "Signed PODs, photographs and gate entries that must be linked to the right consignment." },
      { title: "Charge validation", body: "Weight, distance, surcharge and detention charges that must match the agreed rate card." },
      { title: "Detention and demurrage", body: "Clock-based charges where a day of disagreement is expensive." },
      { title: "Multi-modal documentation", body: "Road, rail, air and sea documents in one operating system." },
    ],
    workflows: [
      { title: "Freight invoice audit", body: "Match forwarder and carrier invoices to bookings and contracted rates; flag overcharges with evidence." },
      { title: "POD digitisation", body: "Extract delivery evidence and attach it to the consignment record." },
      { title: "Exception desk", body: "One queue for damaged, short, late and disputed consignments with ownership and ageing." },
    ],
    systems: ["Transport management systems", "Carrier portals", "SAP", "Custom booking systems", "Email"],
    outcomes: [
      "Disputed charges evidenced rather than argued",
      "Delivery proof linked to the invoice that claims it",
      "A single exception queue across modes",
    ],
    relatedServices: ["document-intelligence", "business-process-automation", "ai-integration"],
  },
  {
    slug: "professional-services",
    title: "Professional Services",
    short: "Delivery operations and knowledge work",
    summary:
      "For firms that sell expertise, the operational drag is in proposals, onboarding, time and billing. We automate the repeatable parts and keep the expertise human.",
    image: "office-open-space",
    intro: [
      "Professional services firms lose margin in the gaps: proposal drafting that starts from scratch, onboarding documents chased by email, timesheets that arrive late and incomplete.",
      "We automate the operational scaffolding around the work — the documents, the checklists, the status — so senior people spend their time on the judgement they are paid for.",
    ],
    pressures: [
      { title: "Proposal turnaround", body: "Every engagement starts with a document that is 70% the same as the last one." },
      { title: "Onboarding friction", body: "Client documents collected across email, with no single view of what is missing." },
      { title: "Billing leakage", body: "Work delivered but not recorded, and change requests never raised." },
      { title: "Knowledge sprawl", body: "The answer exists somewhere, in someone's folder, from two years ago." },
    ],
    workflows: [
      { title: "Proposal assembly", body: "Templated proposals generated from a scoped brief, with review before anything is sent." },
      { title: "Client onboarding", body: "Document collection, completeness checks and reminders, with consent recorded." },
      { title: "Engagement reporting", body: "Status, effort and billing signals in one place, from the tools teams already use." },
    ],
    systems: ["CRM", "Google Workspace", "Microsoft 365", "Time tracking", "Document management"],
    outcomes: [
      "Shorter proposal cycle with consistent quality",
      "Onboarding completeness visible at a glance",
      "Fewer unbilled change requests",
    ],
    relatedServices: ["ai-agent-development", "software-engineering", "business-process-automation"],
  },
];

export const getIndustry = (slug: string) => industries.find((i) => i.slug === slug);
