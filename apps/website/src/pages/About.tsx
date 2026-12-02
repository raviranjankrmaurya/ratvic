import { Building2, Compass, Handshake, Ruler, Scale, Users } from "lucide-react";
import {
  Container,
  CTASection,
  Divider,
  Eyebrow,
  ImageReveal,
  MetaRow,
  Parallax,
  PrimaryButton,
  Section,
  SectionHeading,
  SecondaryButton,
  StatsSection,
} from "@ratvic/ui";
import { PageHero } from "@/components/PageHero";
import { usePageMeta } from "@/lib/seo";
import { img } from "@/lib/images";
import { site } from "@/content/site";

const beliefs = [
  {
    icon: Scale,
    title: "Correctness before cleverness",
    body: "If a wrong answer moves money, the calculation is deterministic code with tests — not a model's best guess.",
  },
  {
    icon: Ruler,
    title: "Measured, or not claimed",
    body: "We publish what we can demonstrate. Concept work is labelled as concept work, and client results appear only with written permission.",
  },
  {
    icon: Users,
    title: "The operator is the user",
    body: "The person clearing exceptions at month-end is the primary user of everything we build. Their queue is the product.",
  },
  {
    icon: Compass,
    title: "Governance is architecture",
    body: "Permissions, audit and approval gates live in the data model. A policy document that no code enforces is decoration.",
  },
  {
    icon: Handshake,
    title: "Handover is the deliverable",
    body: "You own the repository, the pipeline and the runbook. A system you cannot operate without us is not finished.",
  },
  {
    icon: Building2,
    title: "Fewer moving parts",
    body: "A modular monolith until scale demands otherwise. No Kubernetes because it looks serious.",
  },
];

const timeline = [
  { year: "Foundation", title: "An engineering practice, not an agency", body: "RATVIC starts from a simple observation: the gap between a working AI prototype and an operable system is mostly unglamorous engineering." },
  { year: "Focus", title: "One workflow, done properly", body: "Rather than a broad automation platform, we build the reconciliation layer between documents and systems of record, where the cost of error is measurable." },
  { year: "Platform", title: "Four surfaces, one design language", body: "Corporate site, customer application, administration console and CRM share tokens, components, types and validation." },
  { year: "Now", title: "Governed operations", body: "The platform ships with RBAC, tenant isolation, audit trails and approval gates from the first migration, because retrofitting governance never works." },
];

export default function About() {
  usePageMeta({
    title: "About RATVIC",
    description:
      "RATVIC is an AI and automation technology company building governed AI operations infrastructure: deterministic matching, AI-assisted extraction and human approval.",
    path: "/about",
  });

  return (
    <>
      <PageHero
        eyebrow="About RATVIC"
        title="An engineering company that happens to work in AI."
        intro="We build the operating layer between documents, decisions and money — with the permissions, evidence and human checkpoints that make automation defensible."
        breadcrumb={[{ label: "About" }]}
        actions={
          <>
            <PrimaryButton href="/book-consultation">Book a consultation</PrimaryButton>
            <SecondaryButton href="/case-studies">See our work</SecondaryButton>
          </>
        }
        meta={
          <MetaRow
            items={[
              { label: "Positioning", value: site.positioning },
              { label: "Focus", value: site.corePositioning },
              { label: "Based in", value: "Bengaluru, India" },
              { label: "Working", value: "Globally, remote-first" },
            ]}
          />
        }
      />

      <Section>
        <Container>
          <div className="grid gap-14 lg:grid-cols-[1fr_1fr] lg:items-start">
            <div>
              <Eyebrow>01 — Our position</Eyebrow>
              <h2 className="mt-5 text-display-md text-ink">
                Technology should not just generate outputs. It should improve business operations.
              </h2>
              <div className="prose-ratvic mt-6">
                <p>
                  Most AI programmes stall at the same place: a demonstration that impresses in a meeting and cannot be
                  put in front of an auditor. The model works, but the surrounding system does not exist — no permission
                  model, no exception handling, no evidence trail, no way to turn it off.
                </p>
                <p>
                  RATVIC exists to build that surrounding system. We call it governed AI operations infrastructure:
                  intelligent, integrated, measurable and governed execution. The intelligence is real, but it is never
                  the part that is trusted with the final decision.
                </p>
                <p>
                  In practice that means we spend more time on schemas, tolerance rules, approval matrices and audit
                  logs than on prompts. It is less exciting to present and considerably more useful to run.
                </p>
              </div>
            </div>
            <div className="grid gap-4">
              <Parallax strength={22}>
                <ImageReveal {...img("architecture-glass", 1600)} className="aspect-[4/5] rounded-lg border border-line" sizes="(min-width: 1024px) 45vw, 100vw" />
              </Parallax>
              <div className="rounded-lg border border-line bg-surface p-6">
                <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-ink-muted">Tagline</p>
                <p className="mt-3 text-display-sm text-ink">{site.tagline}</p>
                <p className="mt-3 text-sm leading-relaxed text-ink-secondary">
                  Four verbs, in order. Build the system. Integrate it with what runs the business. Automate the
                  repeatable path. Govern everything that remains.
                </p>
              </div>
            </div>
          </div>
        </Container>
      </Section>

      <Container>
        <StatsSection
          items={[
            { value: "4", label: "Product surfaces", detail: "Website, customer app, console, CRM." },
            { value: "6", label: "Service lines", detail: "Each with a defined deliverable set." },
            { value: "5", label: "Industries in focus", detail: "Document-heavy operations." },
            { value: "1", label: "Shared design system", detail: "Tokens, components, types, validation." },
          ]}
          note="Facts about how RATVIC is structured — not client metrics"
        />
      </Container>

      <Section className="border-t border-line">
        <Container>
          <SectionHeading
            eyebrow="02 — What we believe"
            title="Six principles we will not trade away."
            description="These are constraints we apply to our own work, including this website."
          />
          <div className="mt-14 grid gap-px overflow-hidden rounded-lg border border-line bg-line sm:grid-cols-2 lg:grid-cols-3">
            {beliefs.map((b) => (
              <div key={b.title} className="bg-surface p-7 transition-colors hover:bg-surface-elevated">
                <b.icon className="size-5 text-accent" aria-hidden />
                <h3 className="mt-5 text-base text-ink">{b.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-secondary">{b.body}</p>
              </div>
            ))}
          </div>
        </Container>
      </Section>

      <Section className="border-t border-line bg-surface/20">
        <Container>
          <div className="grid gap-12 lg:grid-cols-[0.9fr_1.1fr]">
            <div>
              <Eyebrow>03 — How we got here</Eyebrow>
              <h2 className="mt-5 text-display-md text-ink">A deliberate sequence, not a pivot.</h2>
              <p className="mt-4 max-w-md text-sm leading-relaxed text-ink-secondary">
                RATVIC was built in phases: foundations, then the public surface, then the platform, then the controls.
                The sequence is documented in the repository, including what is complete and what is not.
              </p>
              <Divider className="my-8" />
              <p className="text-sm leading-relaxed text-ink-muted">
                We publish our limitations alongside our capabilities. If a feature is not verified, it is described as
                such — here and in the delivery documentation.
              </p>
            </div>
            <ol className="divide-y divide-line border-y border-line">
              {timeline.map((t) => (
                <li key={t.year} className="grid gap-2 py-6 sm:grid-cols-[120px_1fr]">
                  <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-accent">{t.year}</span>
                  <div>
                    <h3 className="text-base text-ink">{t.title}</h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-ink-secondary">{t.body}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </Container>
      </Section>

      <Section id="accessibility" className="border-t border-line">
        <Container>
          <div className="grid gap-10 lg:grid-cols-[0.9fr_1.1fr]">
            <div>
              <Eyebrow>04 — Accessibility &amp; performance</Eyebrow>
              <h2 className="mt-5 text-display-md text-ink">Built to be used by everyone on the team.</h2>
            </div>
            <div className="prose-ratvic">
              <p>
                This site is built with semantic HTML, keyboard-operable navigation, visible focus states and a
                reduced-motion mode that removes every non-essential animation. Images ship as optimised WebP with
                explicit dimensions so nothing shifts as it loads.
              </p>
              <ul>
                <li>Every interactive element is reachable and operable by keyboard.</li>
                <li>Colour contrast targets WCAG 2.2 AA against the dark surface palette.</li>
                <li>Motion respects the operating system's reduced-motion preference.</li>
                <li>Routes are code-split, and images are lazy-loaded below the fold.</li>
              </ul>
              <p>
                If something here does not work for you, tell us at{" "}
                <a href={`mailto:${site.email}`}>{site.email}</a> and we will fix it.
              </p>
            </div>
          </div>
        </Container>
      </Section>

      <CTASection
        headline="Let's build something intelligent."
        body="Bring a process, a document set or an integration problem. We will tell you what is automatable, what should stay human, and what it costs."
        primary={<PrimaryButton size="lg" href="/book-consultation">Start a Conversation</PrimaryButton>}
        secondary={<SecondaryButton size="lg" href="/contact">Contact us</SecondaryButton>}
      />
    </>
  );
}
