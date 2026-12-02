import { Container, Eyebrow, Section } from "@ratvic/ui";
import { useLocation } from "react-router-dom";
import { PageHero } from "@/components/PageHero";
import { usePageMeta } from "@/lib/seo";
import { privacy, terms } from "@/content/legal";
import { site } from "@/content/site";

export default function Legal() {
  const { pathname } = useLocation();
  // Both legal documents share one layout; the route decides which record renders.
  const content = pathname.startsWith("/terms") ? terms : privacy;

  usePageMeta({ title: content.title, description: content.summary, path: `/${content.slug}` });

  return (
    <>
      <PageHero
        eyebrow="Legal"
        title={content.title}
        intro={content.summary}
        breadcrumb={[{ label: content.title }]}
        compact
      />
      <Section>
        <Container>
          <div className="grid gap-12 lg:grid-cols-[220px_1fr] lg:items-start">
            <aside className="lg:sticky lg:top-28">
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-ink-muted">Contents</p>
              <ol className="mt-4 space-y-2 border-l border-line pl-4">
                {content.sections.map((s, i) => (
                  <li key={s.heading} className="text-[13px] leading-relaxed text-ink-secondary">
                    <a href={`#s-${i}`} className="hover:text-ink">
                      {i + 1}. {s.heading}
                    </a>
                  </li>
                ))}
              </ol>
              <p className="mt-6 font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted">
                Last updated {new Date(content.updated).toLocaleDateString("en-IN", { day: "2-digit", month: "long", year: "numeric" })}
              </p>
            </aside>
            <article className="prose-ratvic max-w-prose">
              {content.sections.map((section, i) => (
                <section key={section.heading} id={`s-${i}`} className="scroll-mt-28">
                  <h2>
                    {i + 1}. {section.heading}
                  </h2>
                  {section.body.map((p) => (
                    <p key={p.slice(0, 24)}>{p}</p>
                  ))}
                  {section.list ? (
                    <ul>
                      {section.list.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  ) : null}
                </section>
              ))}
              <div className="mt-12 rounded-lg border border-line bg-surface p-6">
                <Eyebrow>Questions</Eyebrow>
                <p className="mt-3 text-sm text-ink-secondary">
                  Write to{" "}
                  <a href={`mailto:${content.slug === "privacy" ? "privacy@ratvic.com" : "legal@ratvic.com"}`}>
                    {content.slug === "privacy" ? "privacy@ratvic.com" : "legal@ratvic.com"}
                  </a>{" "}
                  or post to {site.address}.
                </p>
              </div>
            </article>
          </div>
        </Container>
      </Section>
    </>
  );
}
