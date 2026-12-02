import { useMemo, useState } from "react";
import { ArticleCard, Container, CTASection, EmptyState, PrimaryButton, Reveal, SecondaryButton, Section, SectionHeading, Tabs } from "@ratvic/ui";
import { PageHero } from "@/components/PageHero";
import { usePageMeta } from "@/lib/seo";
import { img } from "@/lib/images";
import { articles, categories } from "@/content/articles";

export default function Insights() {
  const [category, setCategory] = useState<string>("All");
  usePageMeta({
    title: "Insights",
    description:
      "Engineering and governance notes from RATVIC: deterministic matching, exception design, prompt injection, tenant isolation and what we will not put on a website.",
    path: "/insights",
  });

  const visible = useMemo(() => (category === "All" ? articles : articles.filter((a) => a.category === category)), [category]);
  const featured = articles.find((a) => a.featured) ?? articles[0];

  return (
    <>
      <PageHero
        eyebrow="Insights"
        title="Notes from building governed systems."
        intro="Engineering decisions, governance trade-offs and operational lessons — written by the people doing the work, not a content team."
        breadcrumb={[{ label: "Insights" }]}
      />

      <Section>
        <Container>
          <Reveal>
            <div className="grid gap-8 border-b border-line pb-14 md:grid-cols-2 md:items-center">
              <div className="overflow-hidden rounded-lg border border-line">
                <img
                  src={img(featured.image, 1600).src}
                  alt={img(featured.image).alt}
                  width={1600}
                  height={1000}
                  className="aspect-[16/10] w-full object-cover"
                  loading="eager"
                  decoding="async"
                />
              </div>
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-accent">Featured · {featured.category}</p>
                <h2 className="mt-4 text-display-sm text-ink">
                  <a href={`/insights/${featured.slug}`} className="hover:text-accent">
                    {featured.title}
                  </a>
                </h2>
                <p className="mt-3 max-w-xl text-sm leading-relaxed text-ink-secondary">{featured.excerpt}</p>
                <p className="mt-5 font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted">
                  {new Date(featured.date).toLocaleDateString("en-IN", { day: "2-digit", month: "long", year: "numeric" })} · {featured.readingTime}
                </p>
              </div>
            </div>
          </Reveal>

          <div className="mt-10">
            <Tabs
              tabs={categories.map((c) => ({ id: c, label: c, count: c === "All" ? articles.length : articles.filter((a) => a.category === c).length }))}
              value={category}
              onChange={setCategory}
            />
          </div>

          <div className="mt-10">
            {visible.length === 0 ? (
              <EmptyState title="No articles in this category" description="Try another category — or read the featured piece above." />
            ) : (
              <div className="grid gap-x-8 gap-y-12 md:grid-cols-2 lg:grid-cols-3">
                {visible.map((article, i) => (
                  <Reveal key={article.slug} delay={i * 0.05}>
                    <ArticleCard
                      slug={article.slug}
                      title={article.title}
                      excerpt={article.excerpt}
                      category={article.category}
                      readingTime={article.readingTime}
                      date={article.date}
                      image={img(article.image, 800)}
                    />
                  </Reveal>
                ))}
              </div>
            )}
          </div>
        </Container>
      </Section>

      <Section className="border-t border-line bg-surface/20">
        <Container>
          <SectionHeading
            eyebrow="Editorial policy"
            title="How we write here."
            description="No sponsored posts, no vendor puffery, no invented case studies. If a claim needs a number, it gets a measurement or it does not get published."
          />
        </Container>
      </Section>

      <CTASection
        headline="Let's build something intelligent."
        body="If an article raises a question about your own process, a working session is the fastest way to an answer."
        primary={<PrimaryButton size="lg" href="/book-consultation">Start a Conversation</PrimaryButton>}
        secondary={<SecondaryButton size="lg" href="/contact">Send a brief</SecondaryButton>}
      />
    </>
  );
}
