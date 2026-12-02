import { Link, Navigate, useParams } from "react-router-dom";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { Container, CTASection, Divider, Eyebrow, PrimaryButton, ScrollProgress, SecondaryButton } from "@ratvic/ui";
import { PageHero } from "@/components/PageHero";
import { usePageMeta } from "@/lib/seo";
import { img } from "@/lib/images";
import { articles, getArticle, type Block } from "@/content/articles";

function BlockRenderer({ block }: { block: Block }) {
  switch (block.type) {
    case "p":
      return <p>{block.text}</p>;
    case "h2":
      return <h2>{block.text}</h2>;
    case "h3":
      return <h3>{block.text}</h3>;
    case "ul":
      return (
        <ul>
          {block.items.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      );
    case "ol":
      return (
        <ol className="list-decimal">
          {block.items.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ol>
      );
    case "quote":
      return <blockquote>{block.text}</blockquote>;
    case "code":
      return (
        <pre className="mt-5 overflow-x-auto rounded-sm border border-line bg-bg p-4 font-mono text-[12px] leading-relaxed text-ink-secondary">
          <code>{block.text}</code>
        </pre>
      );
    default:
      return null;
  }
}

export default function ArticleDetail() {
  const { slug = "" } = useParams();
  const article = getArticle(slug);
  if (!article) return <Navigate to="/insights" replace />;

  usePageMeta({ title: article.title, description: article.excerpt, path: `/insights/${article.slug}`, type: "article" });

  const index = articles.findIndex((a) => a.slug === article.slug);
  const next = articles[(index + 1) % articles.length];
  const headings = article.body.filter((b): b is Extract<Block, { type: "h2" }> => b.type === "h2");

  return (
    <>
      <ScrollProgress />
      <PageHero
        eyebrow={`${article.category} · ${article.readingTime}`}
        title={article.title}
        intro={article.excerpt}
        breadcrumb={[{ label: "Insights", to: "/insights" }, { label: article.category }]}
        meta={
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 font-mono text-[10px] uppercase tracking-[0.14em] text-ink-muted">
            <span>{article.author.name}</span>
            <span>{article.author.role}</span>
            <time dateTime={article.date}>{new Date(article.date).toLocaleDateString("en-IN", { day: "2-digit", month: "long", year: "numeric" })}</time>
          </div>
        }
      />

      <Container className="py-16">
        <div className="grid gap-14 lg:grid-cols-[1fr_260px] lg:items-start">
          <article className="prose-ratvic max-w-prose">
            <img
              src={img(article.image, 1600).src}
              alt={img(article.image).alt}
              width={1600}
              height={1000}
              className="mb-10 aspect-[16/9] w-full rounded-lg border border-line object-cover"
              loading="eager"
              decoding="async"
            />
            {article.body.map((block, i) => (
              <BlockRenderer key={i} block={block} />
            ))}

            <Divider className="my-12" />
            <div className="flex flex-wrap items-center justify-between gap-4">
              <Link to="/insights" className="inline-flex items-center gap-1.5 text-sm text-ink-secondary hover:text-ink">
                <ArrowLeft className="size-3.5" aria-hidden /> All insights
              </Link>
              <Link to={`/insights/${next.slug}`} className="group inline-flex items-center gap-2 text-sm text-ink hover:text-accent">
                Next: {next.title.slice(0, 46)}
                {next.title.length > 46 ? "…" : ""}
                <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden />
              </Link>
            </div>
          </article>

          <aside className="hidden lg:sticky lg:top-28 lg:block">
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-ink-muted">In this article</p>
            <ul className="mt-4 space-y-2.5 border-l border-line pl-4">
              {headings.map((h) => (
                <li key={h.text} className="text-[13px] leading-relaxed text-ink-secondary">
                  {h.text}
                </li>
              ))}
            </ul>
            <div className="mt-8 rounded-lg border border-line bg-surface p-5">
              <Eyebrow>Written by</Eyebrow>
              <p className="mt-3 text-sm text-ink">{article.author.name}</p>
              <p className="mt-1 text-xs text-ink-muted">{article.author.role}</p>
            </div>
          </aside>
        </div>
      </Container>

      <CTASection
        headline="Let's build something intelligent."
        body="Bring the problem this article describes. We will show you how it is built, governed and handed over."
        primary={<PrimaryButton size="lg" href="/book-consultation">Start a Conversation</PrimaryButton>}
        secondary={<SecondaryButton size="lg" href="/case-studies">See the work</SecondaryButton>}
      />
    </>
  );
}
