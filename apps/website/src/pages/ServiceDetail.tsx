import { Navigate, useParams, Link } from "react-router-dom";
import { ArrowRight, Check } from "lucide-react";
import {
  Accordion,
  Badge,
  Container,
  CTASection,
  Divider,
  Eyebrow,
  ImageReveal,
  MetaRow,
  PrimaryButton,
  Reveal,
  SecondaryButton,
  Section,
  SectionHeading,
} from "@ratvic/ui";
import { PageHero } from "@/components/PageHero";
import { usePageMeta } from "@/lib/seo";
import { img } from "@/lib/images";
import { getService, services } from "@/content/services";
import { getIndustry } from "@/content/industries";

export default function ServiceDetail() {
  const { slug = "" } = useParams();
  const service = getService(slug);
  if (!service) return <Navigate to="/services" replace />;

  usePageMeta({
    title: `${service.title} — Services`,
    description: service.summary,
    path: `/services/${service.slug}`,
  });

  const related = service.related.map(getService).filter(Boolean);

  return (
    <>
      <PageHero
        eyebrow={`Service — ${service.title}`}
        title={service.tagline}
        intro={service.summary}
        breadcrumb={[{ label: "Services", to: "/services" }, { label: service.navLabel }]}
        actions={
          <>
            <PrimaryButton href="/book-consultation">Discuss this service</PrimaryButton>
            <SecondaryButton href="/case-studies">See related work</SecondaryButton>
          </>
        }
        meta={
          <MetaRow
            items={[
              { label: "Typical start", value: "Diagnostic, 2–3 weeks" },
              { label: "Build window", value: "8–16 weeks" },
              { label: "Deliverable", value: "Working slice + runbook" },
              { label: "Stack", value: service.stack.slice(0, 2).join(", ") },
            ]}
          />
        }
      />

      <Section>
        <Container>
          <div className="grid gap-14 lg:grid-cols-[1.1fr_1fr] lg:items-start">
            <div>
              <Eyebrow>01 — The problem</Eyebrow>
              <div className="prose-ratvic mt-6">
                {service.intro.map((p) => (
                  <p key={p.slice(0, 24)}>{p}</p>
                ))}
              </div>
              <Divider className="my-10" />
              <Eyebrow>02 — What we build</Eyebrow>
              <div className="mt-6 grid gap-px overflow-hidden rounded-lg border border-line bg-line sm:grid-cols-2">
                {service.capabilities.map((c) => (
                  <div key={c.title} className="bg-surface p-6">
                    <h3 className="text-[15px] font-medium text-ink">{c.title}</h3>
                    <p className="mt-2 text-[13px] leading-relaxed text-ink-secondary">{c.body}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:sticky lg:top-28">
              <ImageReveal {...img(service.image, 1600)} className="aspect-[4/3] rounded-lg border border-line" sizes="(min-width: 1024px) 45vw, 100vw" />
              <div className="mt-6 rounded-lg border border-line bg-surface p-6">
                <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-ink-muted">Deliverables</p>
                <ul className="mt-4 space-y-2.5">
                  {service.deliverables.map((d) => (
                    <li key={d} className="flex items-start gap-2 text-[13px] leading-relaxed text-ink-secondary">
                      <Check className="mt-0.5 size-3.5 shrink-0 text-accent" aria-hidden />
                      {d}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </Container>
      </Section>

      <Section className="border-t border-line bg-surface/20">
        <Container>
          <SectionHeading eyebrow="03 — How we work" title="Five steps, each with an artefact you keep." />
          <ol className="mt-12 grid gap-px overflow-hidden rounded-lg border border-line bg-line md:grid-cols-5">
            {service.approach.map((step) => (
              <li key={step.step} className="bg-surface p-6">
                <span className="font-mono text-[10px] tracking-[0.16em] text-accent">{step.step}</span>
                <h3 className="mt-4 text-[15px] text-ink">{step.title}</h3>
                <p className="mt-2 text-[13px] leading-relaxed text-ink-secondary">{step.body}</p>
              </li>
            ))}
          </ol>
        </Container>
      </Section>

      <Section className="border-t border-line">
        <Container>
          <div className="grid gap-12 lg:grid-cols-2">
            <div>
              <Eyebrow>04 — Guardrails</Eyebrow>
              <h2 className="mt-5 text-display-sm text-ink">What this service will not do.</h2>
              <ul className="mt-6 divide-y divide-line border-y border-line">
                {service.guardrails.map((g) => (
                  <li key={g} className="py-4 text-sm leading-relaxed text-ink-secondary">
                    {g}
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <Eyebrow>05 — Common questions</Eyebrow>
              <Accordion className="mt-6" items={service.faqs} />
            </div>
          </div>
        </Container>
      </Section>

      <Section className="border-t border-line bg-surface/20">
        <Container>
          <div className="grid gap-10 md:grid-cols-2">
            <div>
              <Eyebrow>Where it applies</Eyebrow>
              <div className="mt-5 flex flex-wrap gap-2">
                {service.industries.map((slugName) => {
                  const industry = getIndustry(slugName);
                  return industry ? (
                    <Link key={slugName} to={`/industries/${slugName}`}>
                      <Badge tone="neutral" className="transition-colors hover:border-accent/40 hover:text-ink">
                        {industry.title}
                      </Badge>
                    </Link>
                  ) : null;
                })}
              </div>
            </div>
            <div>
              <Eyebrow>Technology</Eyebrow>
              <div className="mt-5 flex flex-wrap gap-2">
                {service.stack.map((s) => (
                  <Badge key={s} tone="primary">
                    {s}
                  </Badge>
                ))}
              </div>
            </div>
          </div>

          <Divider className="my-12" />

          <div className="flex flex-wrap items-center justify-between gap-6">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-ink-muted">Related services</p>
              <div className="mt-3 flex flex-wrap gap-x-6 gap-y-2">
                {related.map((r) => (
                  <Link key={r!.slug} to={`/services/${r!.slug}`} className="group inline-flex items-center gap-1.5 text-sm text-ink hover:text-accent">
                    {r!.title}
                    <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden />
                  </Link>
                ))}
                <Link to="/services" className="text-sm text-ink-secondary hover:text-ink">
                  All {services.length} services
                </Link>
              </div>
            </div>
            <Reveal>
              <PrimaryButton href="/book-consultation">Talk to an engineer</PrimaryButton>
            </Reveal>
          </div>
        </Container>
      </Section>

      <CTASection
        headline="Let's build something intelligent."
        body={`Start with a working session on ${service.title.toLowerCase()}. Bring a real example and we will walk through how it would be built, governed and handed over.`}
        primary={<PrimaryButton size="lg" href="/book-consultation">Start a Conversation</PrimaryButton>}
        secondary={<SecondaryButton size="lg" href="/contact">Send a brief</SecondaryButton>}
      />
    </>
  );
}
