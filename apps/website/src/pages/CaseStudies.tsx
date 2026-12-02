import { useState } from "react";
import { CaseStudyCard, Container, CTASection, EmptyState, PrimaryButton, SecondaryButton, Section, Tabs } from "@ratvic/ui";
import { PageHero } from "@/components/PageHero";
import { usePageMeta } from "@/lib/seo";
import { img } from "@/lib/images";
import { caseStudies } from "@/content/caseStudies";

const filters = ["All", "Concept Project", "Product Demonstration"] as const;

export default function CaseStudies() {
  const [filter, setFilter] = useState<(typeof filters)[number]>("All");
  usePageMeta({
    title: "Case studies",
    description:
      "RATVIC concept projects and product demonstrations: three-way match reconciliation, export document validation and a governed agent workspace. Labelled for what they are.",
    path: "/case-studies",
  });

  const visible = filter === "All" ? caseStudies : caseStudies.filter((c) => c.status === filter);

  return (
    <>
      <PageHero
        eyebrow="Selected work"
        title="Engineering work we can show and explain."
        intro="Every record here is a concept project or a product demonstration built by RATVIC. None is a client engagement, and no performance figure is claimed."
        breadcrumb={[{ label: "Case studies" }]}
        actions={
          <>
            <PrimaryButton href="/book-consultation">Discuss a similar problem</PrimaryButton>
            <SecondaryButton href="/insights">Read the engineering notes</SecondaryButton>
          </>
        }
      />

      <Section>
        <Container>
          <Tabs
            tabs={filters.map((f) => ({
              id: f,
              label: f,
              count: f === "All" ? caseStudies.length : caseStudies.filter((c) => c.status === f).length,
            }))}
            value={filter}
            onChange={(id) => setFilter(id as (typeof filters)[number])}
          />
          <div className="mt-10">
            {visible.length === 0 ? (
              <EmptyState title="Nothing in this category yet" description="We publish concept work as it is completed. Try another filter or talk to us about a specific problem." />
            ) : (
              <div className="grid gap-6 lg:grid-cols-2">
                {visible.map((cs) => (
                  <CaseStudyCard
                    key={cs.slug}
                    slug={cs.slug}
                    title={cs.title}
                    category={cs.category}
                    industry={cs.industry}
                    problem={cs.summary}
                    image={img(cs.image, 1600)}
                    status={cs.status}
                    large
                    className="h-full"
                  />
                ))}
              </div>
            )}
          </div>

          <div className="mt-14 rounded-lg border border-line bg-surface p-7">
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-ink-muted">A note on proof</p>
            <p className="mt-3 max-w-3xl text-sm leading-relaxed text-ink-secondary">
              We publish concept work because it demonstrates architecture and judgement. We do not publish client
              names, logos, awards or percentage improvements without written permission and a measured baseline.
              Where a number would be invented, there is a paragraph instead.
            </p>
          </div>
        </Container>
      </Section>

      <CTASection
        headline="Let's build something intelligent."
        body="If one of these resembles your operation, we can run the same architecture against your documents in a working session."
        primary={<PrimaryButton size="lg" href="/book-consultation">Start a Conversation</PrimaryButton>}
        secondary={<SecondaryButton size="lg" href="/contact">Send a brief</SecondaryButton>}
      />
    </>
  );
}
