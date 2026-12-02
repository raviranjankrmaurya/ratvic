import { ArrowRight, Check } from "lucide-react";
import {
  Container,
  CTASection,
  Eyebrow,
  FlowStrip,
  PrimaryButton,
  Reveal,
  SecondaryButton,
  Section,
  SectionHeading,
  SolutionCard,
  WorkflowVisualization,
} from "@ratvic/ui";
import { Link } from "react-router-dom";
import { PageHero } from "@/components/PageHero";
import { usePageMeta } from "@/lib/seo";
import { reconciliation, solutions } from "@/content/solutions";
import { industries } from "@/content/industries";

const pipeline = ["Purchase Order", "Invoice", "AI Extraction", "Matching Engine", "Exception Detection", "Human Approval"];

export default function Solutions() {
  usePageMeta({
    title: "Solutions",
    description:
      "Governed automation for document-heavy operations. Flagship: invoice and purchase order reconciliation with deterministic matching and human approval.",
    path: "/solutions",
  });

  return (
    <>
      <PageHero
        eyebrow="Solutions"
        title="Where governed automation pays for itself first."
        intro="We start where documents, rules and money meet — because that is where the cost of a wrong answer is measurable and the value of a right one is provable."
        breadcrumb={[{ label: "Solutions" }]}
        actions={
          <>
            <PrimaryButton href="/book-consultation">Book a working session</PrimaryButton>
            <SecondaryButton href="/solutions/invoice-po-reconciliation">Explore reconciliation</SecondaryButton>
          </>
        }
      />

      <Section>
        <Container>
          <div className="grid gap-6 lg:grid-cols-[1fr_1.1fr] lg:items-start">
            <Reveal>
              <SolutionCard
                eyebrow={reconciliation.eyebrow}
                title={reconciliation.title}
                summary={reconciliation.summary}
                href="/solutions/invoice-po-reconciliation"
                metrics={reconciliation.rules}
                className="h-full"
              />
            </Reveal>
            <Reveal delay={0.08}>
              <WorkflowVisualization steps={reconciliation.steps} />
            </Reveal>
          </div>

          <div className="mt-14 rounded-lg border border-line bg-surface p-7">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-ink-muted">The pipeline, in one line</p>
              <Link to="/solutions/invoice-po-reconciliation" className="inline-flex items-center gap-1.5 text-sm text-accent hover:underline">
                Open the solution <ArrowRight className="size-3.5" aria-hidden />
              </Link>
            </div>
            <div className="mt-5">
              <FlowStrip nodes={pipeline} />
            </div>
          </div>
        </Container>
      </Section>

      <Section className="border-t border-line bg-surface/20">
        <Container>
          <SectionHeading
            eyebrow="What makes it different"
            title="Intelligence where it helps. Determinism where it counts."
            description="The distinction is not philosophical — it decides whether a finance team can put the system in front of an auditor."
          />
          <div className="mt-12 grid gap-px overflow-hidden rounded-lg border border-line bg-line md:grid-cols-3">
            {[
              { title: "Provenance on every field", body: "Each extracted value points to a page and a bounding box. A reviewer can see the number on the document." },
              { title: "Rules you can read", body: "Tolerances, approvals and routing are configured and versioned. Every decision records the rule version that fired." },
              { title: "Approval that cannot be faked", body: "Server-side role checks, amount bands and segregation of duties. No client-side approval path exists." },
            ].map((f) => (
              <div key={f.title} className="bg-surface p-7">
                <h3 className="text-base text-ink">{f.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-secondary">{f.body}</p>
              </div>
            ))}
          </div>
        </Container>
      </Section>

      <Section className="border-t border-line">
        <Container>
          <div className="grid gap-12 lg:grid-cols-2">
            <div>
              <Eyebrow>What we deliberately do not automate</Eyebrow>
              <h2 className="mt-5 text-display-md text-ink">Some decisions should stay human.</h2>
              <p className="mt-4 text-sm leading-relaxed text-ink-secondary">
                Every solution we ship has a defined human boundary. It is written into the API, not the brochure.
              </p>
            </div>
            <ul className="divide-y divide-line border-y border-line">
              {[
                "Releasing a payment, without exception.",
                "Approving an invoice above the configured threshold.",
                "Changing vendor bank details without dual verification.",
                "Deleting or overwriting an original document.",
                "Disabling an audit control.",
              ].map((item) => (
                <li key={item} className="flex items-start gap-3 py-4 text-sm text-ink-secondary">
                  <Check className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden />
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </Container>
      </Section>

      <Section className="border-t border-line bg-surface/20">
        <Container>
          <SectionHeading eyebrow="Where it applies" title="Five industries, one document problem." />
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {industries.map((i) => (
              <Link
                key={i.slug}
                to={`/industries/${i.slug}`}
                className="group rounded-lg border border-line bg-surface p-5 transition-colors hover:border-accent/40"
              >
                <p className="text-sm text-ink">{i.title}</p>
                <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">{i.short}</p>
                <ArrowRight className="mt-4 size-3.5 text-ink-muted transition-transform group-hover:translate-x-0.5 group-hover:text-accent" aria-hidden />
              </Link>
            ))}
          </div>
          <p className="mt-8 font-mono text-[10px] uppercase tracking-[0.14em] text-ink-muted">
            {solutions.length} solution documented · more in delivery, not on this page
          </p>
        </Container>
      </Section>

      <CTASection
        headline="Let's build something intelligent."
        body="Bring twenty invoices and the purchase orders they belong to. We will show you exactly how the match, the exception and the approval would work."
        primary={<PrimaryButton size="lg" href="/book-consultation">Start a Conversation</PrimaryButton>}
        secondary={<SecondaryButton size="lg" href="/contact">Send a brief</SecondaryButton>}
      />
    </>
  );
}
