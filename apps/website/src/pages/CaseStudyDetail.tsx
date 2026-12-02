import { Link, Navigate, useParams } from "react-router-dom";
import { ArrowLeft, Check, TriangleAlert } from "lucide-react";
import {
  Badge,
  Container,
  CTASection,
  Divider,
  Eyebrow,
  ImageReveal,
  MetaRow,
  PrimaryButton,
  SecondaryButton,
  Section,
} from "@ratvic/ui";
import { PageHero } from "@/components/PageHero";
import { usePageMeta } from "@/lib/seo";
import { img } from "@/lib/images";
import { caseStudies, getCaseStudy } from "@/content/caseStudies";

export default function CaseStudyDetail() {
  const { slug = "" } = useParams();
  const cs = getCaseStudy(slug);
  if (!cs) return <Navigate to="/case-studies" replace />;

  usePageMeta({
    title: cs.title,
    description: cs.summary,
    path: `/case-studies/${cs.slug}`,
    type: "article",
  });

  const others = caseStudies.filter((c) => c.slug !== cs.slug);

  return (
    <>
      <PageHero
        eyebrow={`${cs.category} — ${cs.status}`}
        title={cs.title}
        intro={cs.summary}
        breadcrumb={[{ label: "Case studies", to: "/case-studies" }, { label: cs.industry }]}
        meta={
          <MetaRow
            items={[
              { label: "Industry", value: cs.industry },
              { label: "Discipline", value: cs.category },
              { label: "Status", value: <Badge tone="warning">{cs.status}</Badge> },
              { label: "Year", value: cs.year },
            ]}
          />
        }
      />

      <Section>
        <Container>
          <ImageReveal {...img(cs.image, 1600)} className="aspect-[16/9] rounded-lg border border-line" sizes="100vw" priority />

          <div className="mt-14 grid gap-14 lg:grid-cols-[1fr_320px] lg:items-start">
            <div>
              <Eyebrow>01 — The problem</Eyebrow>
              <div className="prose-ratvic mt-6">
                {cs.problem.map((p) => (
                  <p key={p.slice(0, 24)}>{p}</p>
                ))}
              </div>

              <Divider className="my-10" />

              <Eyebrow>02 — What we built</Eyebrow>
              <div className="prose-ratvic mt-6">
                {cs.solution.map((p) => (
                  <p key={p.slice(0, 24)}>{p}</p>
                ))}
              </div>

              <Divider className="my-10" />

              <Eyebrow>03 — Outcome</Eyebrow>
              <h2 className="mt-5 text-display-sm text-ink">{cs.outcome.headline}</h2>
              <div className="prose-ratvic mt-4">
                {cs.outcome.body.map((p) => (
                  <p key={p.slice(0, 24)}>{p}</p>
                ))}
              </div>

              <div className="mt-8 rounded-lg border border-warning/30 bg-warning/5 p-6">
                <p className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.14em] text-warning">
                  <TriangleAlert className="size-3.5" aria-hidden /> Limitations, stated plainly
                </p>
                <ul className="mt-4 space-y-2">
                  {cs.limitations.map((l) => (
                    <li key={l} className="text-[13px] leading-relaxed text-ink-secondary">
                      {l}
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <aside className="space-y-6 lg:sticky lg:top-28">
              <div className="rounded-lg border border-line bg-surface p-6">
                <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-ink-muted">Technology</p>
                <ul className="mt-4 space-y-2">
                  {cs.technology.map((t) => (
                    <li key={t} className="flex items-start gap-2 text-[13px] text-ink-secondary">
                      <Check className="mt-0.5 size-3.5 shrink-0 text-accent" aria-hidden />
                      {t}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="rounded-lg border border-line bg-surface p-6">
                <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-ink-muted">Other work</p>
                <ul className="mt-4 space-y-3">
                  {others.map((o) => (
                    <li key={o.slug}>
                      <Link to={`/case-studies/${o.slug}`} className="text-sm text-ink-secondary transition-colors hover:text-ink">
                        {o.title}
                      </Link>
                    </li>
                  ))}
                </ul>
                <Link to="/case-studies" className="mt-5 inline-flex items-center gap-1.5 text-xs text-accent hover:underline">
                  <ArrowLeft className="size-3" aria-hidden /> All case studies
                </Link>
              </div>
            </aside>
          </div>
        </Container>
      </Section>

      <CTASection
        headline="Let's build something intelligent."
        body="We can walk through this architecture in detail — including what we would change for your environment."
        primary={<PrimaryButton size="lg" href="/book-consultation">Start a Conversation</PrimaryButton>}
        secondary={<SecondaryButton size="lg" href="/contact">Send a brief</SecondaryButton>}
      />
    </>
  );
}
