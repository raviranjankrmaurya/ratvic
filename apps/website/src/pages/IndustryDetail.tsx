import { Link, Navigate, useParams } from "react-router-dom";
import { ArrowRight, Check } from "lucide-react";
import {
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
import { getIndustry, industries } from "@/content/industries";
import { getService } from "@/content/services";

export default function IndustryDetail() {
  const { slug = "" } = useParams();
  const industry = getIndustry(slug);
  if (!industry) return <Navigate to="/industries" replace />;

  usePageMeta({
    title: `${industry.title} — Industries`,
    description: industry.summary,
    path: `/industries/${industry.slug}`,
  });

  const others = industries.filter((i) => i.slug !== industry.slug);

  return (
    <>
      <PageHero
        eyebrow={`Industry — ${industry.title}`}
        title={industry.summary}
        breadcrumb={[{ label: "Industries", to: "/industries" }, { label: industry.title }]}
        actions={
          <>
            <PrimaryButton href="/book-consultation">Discuss your operation</PrimaryButton>
            <SecondaryButton href="/solutions/invoice-po-reconciliation">See reconciliation</SecondaryButton>
          </>
        }
        meta={
          <MetaRow
            items={[
              { label: "Focus", value: industry.short },
              { label: "Systems", value: industry.systems.slice(0, 2).join(", ") },
              { label: "Service lines", value: `${industry.relatedServices.length} apply` },
              { label: "Approach", value: "Governed automation" },
            ]}
          />
        }
      />

      <Section>
        <Container>
          <div className="grid gap-14 lg:grid-cols-[1.05fr_1fr] lg:items-start">
            <div>
              <Eyebrow>01 — Context</Eyebrow>
              <div className="prose-ratvic mt-6">
                {industry.intro.map((p) => (
                  <p key={p.slice(0, 24)}>{p}</p>
                ))}
              </div>
              <Divider className="my-10" />
              <Eyebrow>02 — Pressure points</Eyebrow>
              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                {industry.pressures.map((p) => (
                  <div key={p.title} className="rounded-lg border border-line bg-surface p-5">
                    <h3 className="text-[15px] text-ink">{p.title}</h3>
                    <p className="mt-2 text-[13px] leading-relaxed text-ink-secondary">{p.body}</p>
                  </div>
                ))}
              </div>
            </div>
            <div className="lg:sticky lg:top-28">
              <ImageReveal {...img(industry.image, 1600)} className="aspect-[4/5] rounded-lg border border-line" sizes="(min-width: 1024px) 45vw, 100vw" />
              <div className="mt-6 rounded-lg border border-line bg-surface p-6">
                <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-ink-muted">Systems in scope</p>
                <div className="mt-4 flex flex-wrap gap-2">
                  {industry.systems.map((s) => (
                    <Badge key={s}>{s}</Badge>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </Container>
      </Section>

      <Section className="border-t border-line bg-surface/20">
        <Container>
          <SectionHeading eyebrow="03 — Workflows we build" title="Where we start, in this industry." />
          <div className="mt-12 grid gap-px overflow-hidden rounded-lg border border-line bg-line md:grid-cols-2">
            {industry.workflows.map((w) => (
              <div key={w.title} className="bg-surface p-7">
                <h3 className="text-base text-ink">{w.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-secondary">{w.body}</p>
              </div>
            ))}
          </div>

          <div className="mt-12 grid gap-10 lg:grid-cols-2">
            <div>
              <Eyebrow>What improvement looks like</Eyebrow>
              <ul className="mt-5 divide-y divide-line border-y border-line">
                {industry.outcomes.map((o) => (
                  <li key={o} className="flex items-start gap-3 py-4 text-sm text-ink-secondary">
                    <Check className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden />
                    {o}
                  </li>
                ))}
              </ul>
              <p className="mt-4 text-xs leading-relaxed text-ink-muted">
                Directional outcomes, not published client metrics. We report measured figures only with written
                permission.
              </p>
            </div>
            <div>
              <Eyebrow>Service lines that apply</Eyebrow>
              <div className="mt-5 space-y-2">
                {industry.relatedServices.map((s) => {
                  const service = getService(s);
                  return service ? (
                    <Link
                      key={s}
                      to={`/services/${s}`}
                      className="group flex items-center justify-between gap-3 rounded-sm border border-line bg-surface px-4 py-3 transition-colors hover:border-accent/40"
                    >
                      <span>
                        <span className="block text-sm text-ink">{service.title}</span>
                        <span className="mt-0.5 block text-xs text-ink-muted">{service.tagline}</span>
                      </span>
                      <ArrowRight className="size-3.5 shrink-0 text-ink-muted transition-transform group-hover:translate-x-0.5" aria-hidden />
                    </Link>
                  ) : null;
                })}
              </div>
            </div>
          </div>
        </Container>
      </Section>

      <Section className="border-t border-line">
        <Container>
          <SectionHeading eyebrow="Other industries" title="Same pattern, different paperwork." />
          <div className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {others.map((o) => (
              <Reveal key={o.slug}>
                <Link
                  to={`/industries/${o.slug}`}
                  className="group block rounded-lg border border-line bg-surface p-5 transition-colors hover:border-accent/40"
                >
                  <p className="text-sm text-ink">{o.title}</p>
                  <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">{o.short}</p>
                </Link>
              </Reveal>
            ))}
          </div>
        </Container>
      </Section>

      <CTASection
        headline="Let's build something intelligent."
        body={`A working session on ${industry.title.toLowerCase()} operations: bring a document set and the rules your team applies to it.`}
        primary={<PrimaryButton size="lg" href="/book-consultation">Start a Conversation</PrimaryButton>}
        secondary={<SecondaryButton size="lg" href="/contact">Send a brief</SecondaryButton>}
      />
    </>
  );
}
