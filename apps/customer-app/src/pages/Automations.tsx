import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { Badge, EmptyState, PageHeader, SectionCard, WorkflowVisualization } from "@ratvic/ui";
import { reconciliation } from "@/content/automations";

export default function Automations() {
  return (
    <div>
      <PageHeader
        eyebrow="Automations"
        title="The workflows running for your organisation"
        description="Deterministic steps with explicit human checkpoints. AI is used for reading and explaining, never for arithmetic or permissions."
      />

      <SectionCard title="Invoice reconciliation pipeline" description="Active · version 4 of the tolerance policy">
        <WorkflowVisualization steps={reconciliation} />
      </SectionCard>

      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        {[
          { title: "Document intake", body: "Upload, email or API. Duplicate detection runs before extraction.", tone: "success" as const, state: "Active" },
          { title: "Exception routing", body: "Reason codes assign an owner and start the ageing clock.", tone: "success" as const, state: "Active" },
          { title: "Approval chain", body: "Role-based, amount-banded, second approver above ₹5,00,000.", tone: "success" as const, state: "Active" },
        ].map((item) => (
          <SectionCard key={item.title} title={item.title} description={item.body} actions={<Badge tone={item.tone}>{item.state}</Badge>}>
            <p className="text-xs text-ink-muted">
              Configured by your administrator. Changes are versioned, and every decision records the version that
              produced it.
            </p>
          </SectionCard>
        ))}
      </div>

      <div className="mt-6">
        <SectionCard title="Custom automations" description="Built with RATVIC engineering">
          <EmptyState
            title="No custom automations configured"
            description="Beyond the reconciliation pipeline, automations are built with our engineering team against your process — not switched on from a template gallery."
            action={
              <Link to="/settings" className="inline-flex items-center gap-1.5 text-sm text-accent hover:underline">
                Review tolerance policy <ArrowRight className="size-3.5" aria-hidden />
              </Link>
            }
          />
        </SectionCard>
      </div>
    </div>
  );
}
