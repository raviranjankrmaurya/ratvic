import { ArrowRight, Check, ShieldCheck, TriangleAlert } from "lucide-react";
import { Link } from "react-router-dom";
import {
  Accordion,
  Badge,
  Container,
  CTASection,
  DashboardPreview,
  Divider,
  Eyebrow,
  ImageReveal,
  MetaRow,
  PrimaryButton,
  SecondaryButton,
  Section,
  SectionHeading,
  WorkflowVisualization,
} from "@ratvic/ui";
import { PageHero } from "@/components/PageHero";
import { usePageMeta } from "@/lib/seo";
import { img } from "@/lib/images";
import { reconciliation } from "@/content/solutions";
import { industries } from "@/content/industries";

export default function SolutionDetail() {
  usePageMeta({
    title: "Invoice & Purchase Order Reconciliation",
    description:
      "AI-assisted extraction, deterministic matching, exception detection and human approval for invoice and purchase order reconciliation. No automated payment release.",
    path: "/solutions/invoice-po-reconciliation",
  });

  return (
    <>
      <PageHero
        eyebrow={reconciliation.eyebrow}
        title={reconciliation.title}
        intro={reconciliation.tagline}
        breadcrumb={[{ label: "Solutions", to: "/solutions" }, { label: "Invoice & PO Reconciliation" }]}
        actions={
          <>
            <PrimaryButton href="/book-consultation">See it with your documents</PrimaryButton>
            <SecondaryButton href="#workflow">Walk the workflow</SecondaryButton>
          </>
        }
        meta={
          <MetaRow
            items={[
              { label: "Matching", value: "Deterministic Java" },
              { label: "Extraction", value: "AI-assisted" },
              { label: "Approval", value: "Human, role-based" },
              { label: "Payment release", value: "Never automated" },
            ]}
          />
        }
      />

      <Section>
        <Container>
          <div className="grid gap-14 lg:grid-cols-[1fr_1fr] lg:items-start">
            <div>
              <Eyebrow>01 — The problem</Eyebrow>
              <div className="prose-ratvic mt-6">
                {reconciliation.problem.map((p) => (
                  <p key={p.slice(0, 20)}>{p}</p>
                ))}
              </div>
            </div>
            <div className="grid gap-4">
              <ImageReveal {...img("finance-operations", 1600)} className="aspect-[16/10] rounded-lg border border-line" sizes="(min-width: 1024px) 45vw, 100vw" />
              <div className="rounded-lg border border-warning/30 bg-warning/5 p-5">
                <p className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.14em] text-warning">
                  <TriangleAlert className="size-3.5" aria-hidden /> The failure mode we design against
                </p>
                <p className="mt-2.5 text-sm leading-relaxed text-ink-secondary">
                  A confident number with no provenance. Finance cannot post to a ledger on confidence, and an auditor
                  cannot reconstruct a decision from a chat transcript.
                </p>
              </div>
            </div>
          </div>
        </Container>
      </Section>

      <Section id="workflow" className="border-t border-line bg-surface/20">
        <Container>
          <SectionHeading
            eyebrow="02 — The workflow"
            title="Purchase order to approval, with the decision recorded at each step."
            description="Select a step to see what the platform does and what it produces. This is the same component used in the customer application."
          />
          <div className="mt-12">
            <WorkflowVisualization steps={reconciliation.steps} />
          </div>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {reconciliation.rules.map((rule) => (
              <div key={rule.label} className="rounded-lg border border-line bg-surface p-5">
                <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted">{rule.label}</p>
                <p className="mt-2 text-sm text-ink">{rule.value}</p>
              </div>
            ))}
          </div>
        </Container>
      </Section>

      <Section className="border-t border-line">
        <Container>
          <SectionHeading
            eyebrow="03 — Inside the product"
            title="The reconciliation workspace."
            description="An original interface composition from the customer application: filter by status, inspect an exception, and see the rule that fired. Values shown are demonstration data."
          />
          <div className="mt-12">
            <DashboardPreview />
          </div>
          <p className="mt-4 font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted">
            Demonstration data · the customer application requires authentication and organisation membership
          </p>
        </Container>
      </Section>

      <Section className="border-t border-line bg-surface/20">
        <Container>
          <div className="grid gap-14 lg:grid-cols-[1fr_1fr]">
            <div>
              <Eyebrow>04 — Capabilities</Eyebrow>
              <div className="mt-6 divide-y divide-line border-y border-line">
                {reconciliation.features.map((f) => (
                  <div key={f.title} className="py-5">
                    <h3 className="text-[15px] text-ink">{f.title}</h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-ink-secondary">{f.body}</p>
                  </div>
                ))}
              </div>
            </div>
            <div>
              <Eyebrow>05 — How it is built</Eyebrow>
              <div className="prose-ratvic mt-6">
                {reconciliation.howItWorks.map((p) => (
                  <p key={p.slice(0, 20)}>{p}</p>
                ))}
              </div>
              <div className="mt-8 rounded-lg border border-line bg-surface p-6">
                <p className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.14em] text-accent">
                  <ShieldCheck className="size-3.5" aria-hidden /> Guardrails
                </p>
                <ul className="mt-4 space-y-2.5">
                  {reconciliation.guardrails.map((g) => (
                    <li key={g} className="flex items-start gap-2 text-[13px] leading-relaxed text-ink-secondary">
                      <Check className="mt-0.5 size-3.5 shrink-0 text-accent" aria-hidden />
                      {g}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </Container>
      </Section>

      <Section className="border-t border-line">
        <Container>
          <div className="grid gap-12 lg:grid-cols-2">
            <div>
              <Eyebrow>06 — Questions</Eyebrow>
              <Accordion className="mt-6" items={reconciliation.faqs} />
            </div>
            <div>
              <Eyebrow>Industries</Eyebrow>
              <div className="mt-6 grid gap-3 sm:grid-cols-2">
                {industries.map((i) => (
                  <Link
                    key={i.slug}
                    to={`/industries/${i.slug}`}
                    className="group flex items-center justify-between gap-3 rounded-sm border border-line bg-surface px-4 py-3 transition-colors hover:border-accent/40"
                  >
                    <span className="text-sm text-ink">{i.title}</span>
                    <ArrowRight className="size-3.5 text-ink-muted transition-transform group-hover:translate-x-0.5" aria-hidden />
                  </Link>
                ))}
              </div>
              <Divider className="my-8" />
              <div className="flex flex-wrap gap-2">
                {["Spring Boot", "Java 21", "PostgreSQL", "Spring AI", "React", "Flyway", "Redis", "Docker"].map((t) => (
                  <Badge key={t} tone="primary">
                    {t}
                  </Badge>
                ))}
              </div>
            </div>
          </div>
        </Container>
      </Section>

      <CTASection
        headline="Let's build something intelligent."
        body="A working session on your documents: we run the extraction, show the match result and walk the exception path with you."
        primary={<PrimaryButton size="lg" href="/book-consultation">Start a Conversation</PrimaryButton>}
        secondary={<SecondaryButton size="lg" href="/contact">Send a brief</SecondaryButton>}
      />
    </>
  );
}
