import type { AssetKey } from "./assets.generated";

export type Block =
  | { type: "p"; text: string }
  | { type: "h2"; text: string }
  | { type: "h3"; text: string }
  | { type: "ul"; items: string[] }
  | { type: "ol"; items: string[] }
  | { type: "quote"; text: string }
  | { type: "code"; lang: string; text: string };

export type Article = {
  slug: string;
  title: string;
  excerpt: string;
  category: "Engineering" | "Governance" | "Operations" | "Product";
  date: string;
  readingTime: string;
  author: { name: string; role: string };
  image: AssetKey;
  featured?: boolean;
  body: Block[];
};

export const articles: Article[] = [
  {
    slug: "why-financial-matching-must-not-call-a-language-model",
    title: "Why financial matching must not call a language model",
    excerpt:
      "Extraction is a perception problem, where models excel. Matching is an arithmetic and policy problem, where they introduce variance you cannot audit.",
    category: "Engineering",
    date: "2026-11-18",
    readingTime: "7 min read",
    author: { name: "RATVIC Engineering", role: "Platform team" },
    image: "finance-operations",
    featured: true,
    body: [
      {
        type: "p",
        text: "There is a tempting architecture for invoice automation: hand the purchase order and the invoice to a large model, ask whether they agree, and take the answer. It demos beautifully. It fails the first audit.",
      },
      { type: "h2", text: "Two different problems wearing the same clothes" },
      {
        type: "p",
        text: "Reading a scanned invoice is a perception problem. The pixels are noisy, the layouts vary, and a model that has seen millions of documents genuinely outperforms a template. This is where AI earns its place.",
      },
      {
        type: "p",
        text: "Deciding whether an invoice is payable is an arithmetic and policy problem. Given 40 line items, a tolerance of 0.5% on unit price, a quantity tolerance of zero, and a goods receipt, the answer is determinate. There is one correct outcome, and the business must be able to reproduce it months later.",
      },
      {
        type: "p",
        text: "A language model asked to solve the second problem returns a plausible answer with no derivation. Ask it twice and you may get two answers. Neither is a rule you can put in a policy document.",
      },
      { type: "h2", text: "What determinism buys you" },
      {
        type: "ul",
        items: [
          "Reproducibility: the same inputs and rule version produce the same result, forever.",
          "Testability: you can write a unit test for a tolerance breach and it either passes or it does not.",
          "Explainability: every variance has a reason code, not a paragraph.",
          "Auditability: the record stores the rule version that produced the decision.",
        ],
      },
      {
        type: "p",
        text: "Our matching engine is ordinary Java. It receives typed line items, applies configured tolerances, and emits a match result with per-line status and reason codes. It has no model dependency, no network call and no non-determinism.",
      },
      { type: "h2", text: "Where the model still helps" },
      {
        type: "ul",
        items: [
          "Extraction: turning a page into typed fields, with per-field confidence.",
          "Classification: deciding whether a document is an invoice, credit note or delivery note.",
          "Explanation: drafting a human-readable summary of why a variance occurred, clearly labelled as a summary.",
          "Correspondence: drafting the vendor email that asks for a corrected invoice.",
        ],
      },
      {
        type: "p",
        text: "Notice the pattern: the model handles language and perception. The code handles numbers, permissions and policy. When those responsibilities blur, the system becomes impossible to defend.",
      },
      { type: "h2", text: "A practical rule" },
      {
        type: "quote",
        text: "If a wrong answer would move money, a person approves it and deterministic code computes it. Everything else can be probabilistic.",
      },
      {
        type: "p",
        text: "That rule is not anti-AI. It is the reason AI can be deployed in finance at all: the parts that need to be right are not left to a model's judgement, so the parts that benefit from a model can be used freely.",
      },
    ],
  },
  {
    slug: "the-touchless-rate-is-not-the-goal",
    title: "The touchless rate is not the goal",
    excerpt:
      "Automation programmes chase a percentage and miss the point. What finance teams actually buy is a shorter exception list and a defensible record.",
    category: "Operations",
    date: "2026-11-04",
    readingTime: "6 min read",
    author: { name: "RATVIC Advisory", role: "Operations practice" },
    image: "industrial-crane",
    body: [
      {
        type: "p",
        text: "Every automation vendor leads with a touchless rate. It is an easy number to present and a hard number to trust, because it depends entirely on which documents you count and what you classify as an exception.",
      },
      { type: "h2", text: "Three numbers that matter more" },
      {
        type: "ol",
        items: [
          "Exception ageing: how long an unmatched item waits before someone owns it. This is where the cost sits.",
          "Rework rate: how often an automated decision is reversed by a human. This is where the trust sits.",
          "Evidence completeness: the proportion of decisions that can be reconstructed from the record alone. This is where the audit sits.",
        ],
      },
      {
        type: "p",
        text: "A process with a 60% touchless rate and a two-day exception age is better than one at 85% with a three-week tail. The first has a working process; the second has a hidden backlog.",
      },
      { type: "h2", text: "Why the tail is the real problem" },
      {
        type: "p",
        text: "In most AP teams, 80% of documents are easy and 20% consume 80% of the effort. Automating the easy 80% produces an impressive dashboard and leaves the hard 20% exactly as it was — except now it arrives in a queue with a different name.",
      },
      {
        type: "p",
        text: "The useful design question is not 'how much can we automate?' but 'what does the exception path look like, and who owns each reason code?' Answer that first and the touchless rate becomes a by-product.",
      },
      { type: "h2", text: "What to measure in the first ninety days" },
      {
        type: "ul",
        items: [
          "Cycle time from document receipt to approved, segmented by document quality.",
          "Exception count by reason code, week over week.",
          "Reversal rate on automated decisions, with the reasons.",
          "Time to produce evidence for a sample of twenty invoices.",
        ],
      },
      {
        type: "p",
        text: "Measure those four before and after, from the same tables the workflow writes to, and the business case writes itself. Assert them from a slide and it will be challenged.",
      },
    ],
  },
  {
    slug: "prompt-injection-is-a-permissions-problem",
    title: "Prompt injection is a permissions problem",
    excerpt:
      "You cannot prompt your way out of a document that contains instructions. You can, however, make sure the agent is not allowed to obey them.",
    category: "Governance",
    date: "2026-10-21",
    readingTime: "8 min read",
    author: { name: "RATVIC Security", role: "Governance practice" },
    image: "data-center-servers",
    body: [
      {
        type: "p",
        text: "An agent that reads vendor invoices will eventually read a document containing text designed to change its behaviour. That is not a hypothetical attack; it is a Tuesday.",
      },
      { type: "h2", text: "Why filtering does not solve it" },
      {
        type: "p",
        text: "Instruction detection helps, but it is a classifier competing with an adversary who can iterate. Treat it as a signal, never as the control.",
      },
      { type: "h2", text: "The controls that do work" },
      {
        type: "ol",
        items: [
          "Tool allowlists: an extraction agent has no tool that can send email, move money or change a vendor record. An injected instruction has nothing to reach.",
          "Typed outputs: the agent returns a schema-validated object. Free-form text never becomes an action.",
          "Separated content: untrusted document text is passed as data with delimiters, never concatenated into the instruction section of the prompt.",
          "Least privilege: the agent's service identity can read the documents it needs and nothing else.",
          "Human gates: any action with external consequence requires an approval that a document cannot forge.",
          "Audit: every tool call is logged with its arguments, so an anomalous pattern is detectable after the fact.",
        ],
      },
      { type: "h2", text: "Design as if the model will be fooled" },
      {
        type: "p",
        text: "Assume the model will follow a malicious instruction at some point. Then ask: what is the worst thing it could do with the permissions it has? If the answer is 'return a wrong field value, which is then validated against arithmetic and routed to review', you have a resilient system.",
      },
      {
        type: "quote",
        text: "Prompt hardening is a mitigation. Permission design is the control.",
      },
    ],
  },
  {
    slug: "designing-for-the-exception-path",
    title: "Designing for the exception path first",
    excerpt:
      "Most automation is designed around the happy path and inherits the exception process as technical debt. It should be the other way round.",
    category: "Product",
    date: "2026-10-02",
    readingTime: "5 min read",
    author: { name: "RATVIC Design", role: "Product design" },
    image: "warehouse-operations",
    body: [
      {
        type: "p",
        text: "Ask an operations team to describe a process and they describe the normal case. Ask them where their week goes and they describe the exceptions. The two descriptions rarely meet in a design document.",
      },
      { type: "h2", text: "What an exception needs" },
      {
        type: "ul",
        items: [
          "A reason code that a report can group by.",
          "An owner, by rule rather than by memory.",
          "The evidence, one click away, in the original document.",
          "An ageing clock that escalates.",
          "A resolution that feeds back into the rule set.",
        ],
      },
      {
        type: "p",
        text: "When those five exist, the exception path stops being a queue and becomes a process. The happy path then becomes trivial to automate, because it is the case where none of this fires.",
      },
      { type: "h2", text: "The test" },
      {
        type: "p",
        text: "Take the last ten things that went wrong. Can you find each one in the system, see who owned it, and read why it happened? If not, the automation is a wrapper around an undocumented process, and it will not survive its first month-end.",
      },
    ],
  },
  {
    slug: "what-tenant-isolation-actually-requires",
    title: "What tenant isolation actually requires",
    excerpt:
      "A tenant_id column is not isolation. Isolation is a query layer, a database policy and a test suite that tries to break both.",
    category: "Engineering",
    date: "2026-09-16",
    readingTime: "7 min read",
    author: { name: "RATVIC Engineering", role: "Platform team" },
    image: "architecture-glass",
    body: [
      {
        type: "p",
        text: "Multi-tenant SaaS leaks the same way every time: one query written without the organisation filter, in a code path nobody reviewed, usually added under deadline.",
      },
      { type: "h2", text: "Layer one: the query layer" },
      {
        type: "p",
        text: "No repository method may be callable without a tenant context. We enforce it with a base repository that requires an organisation id, plus a request-scoped tenant holder populated from the authenticated principal — never from a request parameter.",
      },
      { type: "h2", text: "Layer two: the database" },
      {
        type: "p",
        text: "PostgreSQL row-level security provides a second, independent control. Every tenant-scoped table carries a policy that compares the row's organisation to a session variable set by the connection, so even a query that forgets the filter returns nothing.",
      },
      {
        type: "code",
        lang: "sql",
        text: "ALTER TABLE invoices ENABLE ROW LEVEL SECURITY;\nCREATE POLICY invoice_tenant_isolation ON invoices\n  USING (org_id = current_setting('ratvic.org_id')::uuid);",
      },
      { type: "h2", text: "Layer three: the tests" },
      {
        type: "p",
        text: "Every entity gets an isolation test: create as organisation A, authenticate as organisation B, attempt read, update, delete and list. All four must fail. The suite runs in CI, so the guarantee is not a document.",
      },
      {
        type: "p",
        text: "Isolation is only real when a test would fail if it broke.",
      },
    ],
  },
  {
    slug: "what-we-will-not-put-on-our-website",
    title: "What we will not put on our website",
    excerpt:
      "No invented logos, no borrowed awards, no performance percentages from a project we cannot name. A short note on why that constraint makes the work better.",
    category: "Governance",
    date: "2026-08-28",
    readingTime: "4 min read",
    author: { name: "RATVIC", role: "Editorial" },
    image: "meeting-room",
    body: [
      {
        type: "p",
        text: "Enterprise buyers are pattern-matched to ignore claims: the logo wall, the 300% figure, the award badge. We could produce all three in an afternoon. We are not going to.",
      },
      { type: "h2", text: "The rules we hold ourselves to" },
      {
        type: "ul",
        items: [
          "No client name or logo without written permission.",
          "No performance figure that is not measured and attributable.",
          "No vendor partnership claim without an agreement to point to.",
          "Concept work labelled as concept work, on the card and in the case study.",
        ],
      },
      {
        type: "p",
        text: "What remains is the thing that actually differentiates an engineering firm: the architecture, the controls, the reasoning, and a demonstration you can open and click.",
      },
      {
        type: "p",
        text: "A website that shows its working is more persuasive than one that shows its trophies.",
      },
    ],
  },
];

export const getArticle = (slug: string) => articles.find((a) => a.slug === slug);
export const categories = ["All", "Engineering", "Governance", "Operations", "Product"] as const;
