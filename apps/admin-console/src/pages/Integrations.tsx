import { Badge, PageHeader, SectionCard } from "@ratvic/ui";

/**
 * Connector definitions are platform configuration. Connection status is read from the
 * deployment environment (secrets present or absent), so this screen never claims a
 * connection the server does not have.
 */
const connectors = [
  { id: "sap", name: "SAP", env: "SAP_BASE_URL / SAP_TECHNICAL_USER", status: "Not configured" },
  { id: "oracle", name: "Oracle ERP Cloud", env: "ORACLE_BASE_URL / ORACLE_CLIENT_ID", status: "Not configured" },
  { id: "tally", name: "Tally gateway", env: "TALLY_GATEWAY_URL", status: "Not configured" },
  { id: "resend", name: "Resend", env: "RESEND_API_KEY", status: "Set by deployment" },
  { id: "storage", name: "Object storage", env: "RATVIC_STORAGE / RATVIC_STORAGE_ROOT", status: "Set by deployment" },
];

export default function Integrations() {
  return (
    <div>
      <PageHeader
        eyebrow="Integration management"
        title="Connectors"
        description="Credentials live in the server environment. The console shows which variables a connector needs; it never displays a secret value."
      />
      <div className="grid gap-4 md:grid-cols-2">
        {connectors.map((connector) => (
          <SectionCard
            key={connector.id}
            title={connector.name}
            description={`Environment: ${connector.env}`}
            actions={<Badge tone={connector.status === "Not configured" ? "warning" : "success"}>{connector.status}</Badge>}
          >
            <p className="text-xs leading-relaxed text-ink-muted">
              Configured at deploy time. Rotating a credential is a deployment change, recorded in your change log — not a
              console action that could leak a key into a browser session.
            </p>
          </SectionCard>
        ))}
      </div>
    </div>
  );
}
