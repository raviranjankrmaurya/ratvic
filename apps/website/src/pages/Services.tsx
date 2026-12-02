import { ArrowRight } from "lucide-react";
import {
  Container,
  CTASection,
  Eyebrow,
  ImageReveal,
  PrimaryButton,
  Reveal,
  SecondaryButton,
  Section,
  SectionHeading,
  ServiceCard,
  Stagger,
  StaggerItem,
} from "@ratvic/ui";
import { Link } from "react-router-dom";
import { PageHero } from "@/components/PageHero";
import { usePageMeta } from "@/lib/seo";
import { img } from "@/lib/images";
import { services } from "@/content/services";
import { industries } from "@/content/industries";

const engagementModels = [
  {
    title: "Diagnostic",
    duration: "2–3 weeks",
    body: "A process and document audit. You get a measured baseline, an exception taxonomy and a costed automation plan — whether or not you build with us.",
    includes: ["Process map with cycle times", "Document corpus sample analysis", "Exception taxonomy", "Implementation plan and estimate"],
  },
  {
    title: "Build",
    duration: "8–16 weeks",
    body: "A working slice of the target workflow in your environment, with extraction, deterministic rules, approvals and audit — deployed, tested and handed over.",
    includes: ["Vertical slice in production-like environment", "Test suites and CI", "Runbooks and training", "Handover session"],
  },
  {
    title: "Operate",
    duration: "Ongoing",
    body: "We run the platform with you: evaluation runs, drift monitoring, rule changes under version control, incident response and quarterly control reports.",
    includes: ["Monitoring and alerting", "Rule and prompt change management", "Quarterly control report", "Named engineering contact"],
  },
];

export default function Services() {
  usePageMeta({
    title: "Services",
    description:
      "Six service lines: AI agent development, business process automation, AI integration, software engineering, document intelligence and AI governance & operations.",
    path: "/services",
  });

  return (
    <>
      <PageHero
        eyebrow="Services"
        title="Six service lines that compose into one operating layer."
        intro="Most engagements start with document intelligence or reconciliation, then extend into agents, integrations and governance. Each line is designed to be useful on its own."
        breadcrumb={[{ label: "Services" }]}
        actions={
          <>
            <PrimaryButton href="/book-consultation">Discuss your process</PrimaryButton>
            <SecondaryButton href="/solutions">See the flagship solution</SecondaryButton>
          </>
        }
      />

      <Section>
        <Container>
          <Stagger className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {services.map((s, i) => (
              <StaggerItem key={s.slug} className="h-full">
                <ServiceCard
                  index={String(i + 1).padStart(2, "0")}
                  title={s.title}
                  summary={s.summary}
                  href={`/services/${s.slug}`}
                  icon={s.icon}
                  tags={s.stack.slice(0, 3)}
                />
              </StaggerItem>
            ))}
          </Stagger>
        </Container>
      </Section>

      <Section className="border-t border-line bg-surface/20">
        <Container>
          <div className="grid gap-12 lg:grid-cols-[0.85fr_1.15fr] lg:items-center">
            <ImageReveal {...img("data-center", 1600)} className="aspect-[4/5] rounded-lg border border-line" sizes="(min-width: 1024px) 38vw, 100vw" />
            <div>
              <Eyebrow>How the lines fit together</Eyebrow>
              <h2 className="mt-5 text-display-md text-ink">Documents in. Decisions out. Evidence throughout.</h2>
              <ol className="mt-8 space-y-5">
                {[
                  { step: "Read", body: "Document intelligence turns pages into typed fields with confidence and provenance." },
                  { step: "Decide", body: "Business process automation applies deterministic rules — tolerances, approvals, routing." },
                  { step: "Connect", body: "AI integration moves records between the platform and your ERP, CRM and messaging systems." },
                  { step: "Extend", body: "AI agent development handles the narrow, repeatable judgement calls that remain." },
                  { step: "Prove", body: "Governance and operations supply permissions, audit, evaluation and kill switches." },
                  { step: "Sustain", body: "Software engineering keeps the whole thing maintainable for year two and beyond." },
                ].map((item) => (
                  <li key={item.step} className="grid gap-1 border-l border-line pl-5 sm:grid-cols-[90px_1fr]">
                    <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-accent">{item.step}</span>
                    <p className="text-sm leading-relaxed text-ink-secondary">{item.body}</p>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </Container>
      </Section>

      <Section className="border-t border-line">
        <Container>
          <SectionHeading
            eyebrow="Engagement models"
            title="Three ways to start, with a defined exit."
            description="Every engagement has a written scope, a deliverable list and a handover. No open-ended retainers without an exit."
          />
          <div className="mt-14 grid gap-4 lg:grid-cols-3">
            {engagementModels.map((model, i) => (
              <Reveal key={model.title} delay={i * 0.06}>
                <div className="flex h-full flex-col rounded-lg border border-line bg-surface p-7">
                  <div className="flex items-baseline justify-between">
                    <h3 className="text-lg text-ink">{model.title}</h3>
                    <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted">{model.duration}</span>
                  </div>
                  <p className="mt-3 text-sm leading-relaxed text-ink-secondary">{model.body}</p>
                  <ul className="mt-6 space-y-2 border-t border-line pt-5">
                    {model.includes.map((item) => (
                      <li key={item} className="flex items-start gap-2 text-[13px] text-ink-secondary">
                        <ArrowRight className="mt-0.5 size-3.5 shrink-0 text-accent" aria-hidden />
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              </Reveal>
            ))}
          </div>
          <div className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-ink-secondary">
            <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-muted">Industries in focus</span>
            {industries.map((i) => (
              <Link key={i.slug} to={`/industries/${i.slug}`} className="text-ink-secondary underline-offset-4 hover:text-ink hover:underline">
                {i.title}
              </Link>
            ))}
          </div>
        </Container>
      </Section>

      <CTASection
        headline="Let's build something intelligent."
        body="Tell us which process hurts most. We will map it, measure it, and tell you honestly whether automation is the answer."
        primary={<PrimaryButton size="lg" href="/book-consultation">Start a Conversation</PrimaryButton>}
        secondary={<SecondaryButton size="lg" href="/contact">Send a brief</SecondaryButton>}
      />
    </>
  );
}
