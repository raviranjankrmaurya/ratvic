import { useState } from "react";
import { Plug } from "lucide-react";
import { Badge, Button, Drawer, PageHeader, SectionCard } from "@ratvic/ui";

type Integration = {
  id: string;
  name: string;
  category: string;
  purpose: string;
  status: "not-connected" | "connected";
  setup: string[];
};

// Status is reported as not-connected until an administrator completes setup in the
// console. No connection is simulated in the customer workspace.
const catalogue: Integration[] = [
  { id: "sap", name: "SAP", category: "ERP", purpose: "Purchase orders, vendor master and goods receipts.", status: "not-connected", setup: ["Create a technical user with read access to PO and GRN tables", "Whitelist the RATVIC egress IP range", "Enter the OData endpoint and credentials in the console"] },
  { id: "oracle", name: "Oracle ERP Cloud", category: "ERP", purpose: "Invoices, POs and payment terms.", status: "not-connected", setup: ["Create an integration user", "Grant the Payables and Procurement read roles", "Provide the REST base URL in the console"] },
  { id: "tally", name: "Tally", category: "Accounting", purpose: "Voucher export and ledger reconciliation.", status: "not-connected", setup: ["Enable the Tally XML/HTTP gateway", "Allow the RATVIC host on your network", "Configure the company and period in the console"] },
  { id: "zoho", name: "Zoho Books", category: "Accounting", purpose: "Bills, vendors and payment records.", status: "not-connected", setup: ["Create an OAuth client in the Zoho API console", "Grant the Books read scope", "Complete the OAuth flow in the console"] },
  { id: "resend", name: "Resend", category: "Email", purpose: "Transactional and campaign email delivery.", status: "not-connected", setup: ["Verify your sending domain", "Create an API key with send permission", "Store the key as a server-side secret, never in the browser"] },
  { id: "s3", name: "Object storage", category: "Storage", purpose: "Immutable storage for original documents.", status: "not-connected", setup: ["Create a bucket with versioning enabled", "Issue a scoped access key", "Configure the bucket and prefix in the console"] },
];

export default function Integrations() {
  const [selected, setSelected] = useState<Integration | null>(null);

  return (
    <div>
      <PageHeader
        eyebrow="Integrations"
        title="Connected systems"
        description="Integrations are configured once by an administrator, with credentials stored server-side. Nothing here connects from the browser."
      />

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {catalogue.map((integration) => (
          <SectionCard
            key={integration.id}
            title={integration.name}
            description={integration.purpose}
            actions={<Badge tone={integration.status === "connected" ? "success" : "neutral"}>{integration.status === "connected" ? "Connected" : "Not connected"}</Badge>}
          >
            <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted">{integration.category}</p>
            <Button size="sm" variant="secondary" className="mt-3" onClick={() => setSelected(integration)} icon={<Plug className="size-3.5" aria-hidden />}>
              View setup steps
            </Button>
          </SectionCard>
        ))}
      </div>

      <Drawer open={Boolean(selected)} onClose={() => setSelected(null)} title={selected ? `Connect ${selected.name}` : "Setup"}>
        {selected ? (
          <div className="space-y-4">
            <p className="text-[13px] leading-relaxed text-ink-secondary">{selected.purpose}</p>
            <ol className="space-y-3">
              {selected.setup.map((step, index) => (
                <li key={step} className="flex gap-3 text-[13px] leading-relaxed text-ink-secondary">
                  <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full border border-line font-mono text-[10px] text-accent">
                    {index + 1}
                  </span>
                  {step}
                </li>
              ))}
            </ol>
            <div className="rounded-sm border border-line bg-bg/60 p-3 text-[11px] leading-relaxed text-ink-muted">
              Credentials are entered in the administration console and stored as server-side secrets. They are never
              sent to this browser, and this workspace cannot create a connection on its own.
            </div>
            <Button size="sm" variant="secondary" onClick={() => setSelected(null)}>
              Close
            </Button>
          </div>
        ) : null}
      </Drawer>
    </div>
  );
}
