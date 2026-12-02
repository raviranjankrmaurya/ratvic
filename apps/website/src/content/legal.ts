export type LegalDoc = {
  slug: "privacy" | "terms";
  title: string;
  updated: string;
  summary: string;
  sections: Array<{ heading: string; body: string[]; list?: string[] }>;
};

export const privacy: LegalDoc = {
  slug: "privacy",
  title: "Privacy Policy",
  updated: "2026-11-01",
  summary:
    "This policy explains what RATVIC collects through this website and the RATVIC platform, why, how long we keep it, and how to exercise your rights. It is written to be read, not to be survived.",
  sections: [
    {
      heading: "Who we are",
      body: [
        "RATVIC Technologies (\"RATVIC\", \"we\", \"us\") operates ratvic.com and the RATVIC platform at app.ratvic.com, console.ratvic.com and crm.ratvic.com.",
        "For questions about this policy or your data, write to privacy@ratvic.com. We aim to respond within seven working days.",
      ],
    },
    {
      heading: "What we collect on this website",
      body: [
        "We collect only what you submit: your name, work email, company, role if you provide it, the topic you selected and the message you wrote. If you book a consultation we also store your preferred date and time, organisation size and the context you provide.",
      ],
      list: [
        "Enquiry and consultation submissions, including the consent record.",
        "Technical data required to serve the site: no advertising trackers, no third-party analytics scripts, no session recording.",
        "Server logs containing IP address, user agent and requested path, retained for security purposes.",
      ],
    },
    {
      heading: "What we collect in the platform",
      body: [
        "If your organisation uses the RATVIC platform, we process documents and records on your instructions as a processor. Your organisation is the controller for that data.",
        "Platform data is isolated per organisation. Access is role-based and every sensitive action is written to an append-only audit log.",
      ],
      list: [
        "Account data: name, email, role, organisation membership, authentication events.",
        "Operational data: documents you upload, extracted fields, match results, approvals and comments.",
        "Audit data: who did what, when, from where, and which rule version applied.",
      ],
    },
    {
      heading: "Why we process it",
      body: [
        "We process website enquiries to respond to you and, where you have consented, to follow up about relevant work. We process platform data to provide the service your organisation has engaged us for.",
        "We do not sell personal data. We do not use your documents to train third-party models.",
      ],
    },
    {
      heading: "AI processing",
      body: [
        "Document extraction may send the minimum necessary content to a model provider under a data processing agreement, or to a self-hosted model inside your network where your policy requires it.",
        "Personal data is minimised and redacted where it is not required for extraction. Model outputs are stored with the record they relate to, so a decision can be reconstructed.",
      ],
    },
    {
      heading: "Sharing",
      body: [
        "We share data with sub-processors only where needed to run the service: cloud hosting, object storage, email delivery and model inference. A current list is available on request under NDA.",
        "We disclose data where legally required, and tell you unless we are prohibited from doing so.",
      ],
    },
    {
      heading: "Retention",
      body: [
        "Website enquiries are retained for 24 months from last contact. Platform data is retained for the term of your agreement plus the period required for audit and legal obligations, then deleted or anonymised.",
        "Audit records are retained for the period agreed in your contract because their purpose is historical verification.",
      ],
    },
    {
      heading: "Your rights",
      body: [
        "Depending on your jurisdiction you may have the right to access, correct, delete, restrict or port your data, to object to processing, and to withdraw consent.",
        "Write to privacy@ratvic.com. We will verify your identity before acting, and we will explain if a legal obligation prevents us from complying.",
      ],
    },
    {
      heading: "Security",
      body: [
        "We use encryption in transit, hashed credentials, role-based access, tenant isolation enforced at the database, secret management outside the codebase, and audit logging of sensitive operations.",
        "No system is perfectly secure. If we become aware of a breach affecting your data, we will notify you and the relevant authority as required by law.",
      ],
    },
    {
      heading: "Cookies",
      body: [
        "This website sets no advertising or analytics cookies. Authentication cookies on the platform are strictly necessary, httpOnly and scoped to the platform domain.",
      ],
    },
    {
      heading: "Changes",
      body: ["We will post any material change on this page and update the date above. Continued use after a change means you accept the updated policy."],
    },
  ],
};

export const terms: LegalDoc = {
  slug: "terms",
  title: "Terms & Conditions",
  updated: "2026-11-01",
  summary:
    "These terms govern your use of this website. Platform use is governed by the master services agreement signed by your organisation, which takes precedence where it conflicts with this page.",
  sections: [
    {
      heading: "Use of this website",
      body: [
        "You may read, link to and quote this website for reasonable purposes with attribution. You may not copy it wholesale, scrape it at volume, or present its content as your own.",
        "Content is provided for information. It is not legal, financial, tax or professional advice, and it is not a binding offer.",
      ],
    },
    {
      heading: "Concept projects and demonstrations",
      body: [
        "Case studies and product demonstrations on this site describe engineering work built by RATVIC. They are labelled Concept Project or Product Demonstration where they are not client engagements.",
        "No client name, logo, award or performance figure is published without written permission. Where no measured result exists, none is claimed.",
      ],
    },
    {
      heading: "No partnership claims",
      body: [
        "Technologies and systems listed on this site are named because we build against them. Listing does not imply a partnership, reseller agreement, certification or endorsement by the vendor.",
      ],
    },
    {
      heading: "Platform terms",
      body: [
        "Access to app.ratvic.com, console.ratvic.com and crm.ratvic.com is governed by your organisation's agreement with RATVIC, including service levels, data processing, security obligations and termination.",
        "You are responsible for the accuracy of documents you upload and for the decisions your users approve.",
      ],
    },
    {
      heading: "Acceptable use",
      body: ["You must not attempt to access another organisation's data, probe the platform for vulnerabilities without written authorisation, or use it to process unlawful content."],
      list: [
        "No unauthorised access attempts, scraping or load testing.",
        "No uploading of malicious files or content designed to manipulate automated processing.",
        "No use of the platform to make automated financial decisions prohibited by your own policy or applicable law.",
      ],
    },
    {
      heading: "Intellectual property",
      body: [
        "The RATVIC name, marks, design system and this website's content belong to RATVIC. Deliverables built for a client are owned by that client as set out in the applicable agreement.",
      ],
    },
    {
      heading: "Limitation of liability",
      body: [
        "To the extent permitted by law, RATVIC is not liable for indirect or consequential loss arising from use of this website. Liability under a signed services agreement is set out in that agreement.",
        "Nothing in these terms limits liability that cannot lawfully be limited.",
      ],
    },
    {
      heading: "Governing law",
      body: ["These terms are governed by the laws of India, and the courts at Bengaluru have exclusive jurisdiction, without prejudice to any arbitration clause in a signed agreement."],
    },
    {
      heading: "Contact",
      body: ["Questions about these terms: legal@ratvic.com."],
    },
  ],
};
