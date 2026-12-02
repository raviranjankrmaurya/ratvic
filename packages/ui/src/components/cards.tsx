import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowRight, ArrowUpRight, Quote } from "lucide-react";
import { cn } from "../lib/cn";
import { Badge } from "./primitives";



export function ServiceCard({
  index,
  title,
  summary,
  href,
  icon: Icon,
  tags,
  className,
}: {
  index: string;
  title: string;
  summary: string;
  href: string;
  icon: LucideIcon;
  tags?: string[];
  className?: string;
}) {
  return (
    <motion.article
      whileHover={{ y: -4 }}
      transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
      className={cn("group relative flex h-full flex-col justify-between overflow-hidden rounded-lg border border-line bg-surface p-6 transition-colors hover:border-accent/40", className)}
    >
      <div>
        <div className="flex items-start justify-between">
          <span className="grid size-10 place-items-center rounded-sm border border-line bg-surface-elevated text-accent transition-colors group-hover:border-accent/40">
            <Icon className="size-[18px]" aria-hidden="true" />
          </span>
          <span className="font-mono text-[11px] text-ink-muted">{index}</span>
        </div>
        <h3 className="mt-6 text-lg font-medium tracking-[-0.01em] text-ink">
          <Link to={href} className="after:absolute after:inset-0 after:content-['']">
            {title}
          </Link>
        </h3>
        <p className="mt-2.5 text-sm leading-relaxed text-ink-secondary">{summary}</p>
      </div>
      <div className="mt-6 flex items-end justify-between gap-4">
        <div className="flex flex-wrap gap-1.5">
          {tags?.slice(0, 3).map((tag) => (
            <span key={tag} className="rounded-full border border-line px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.1em] text-ink-muted">
              {tag}
            </span>
          ))}
        </div>
        <ArrowUpRight className="size-4 shrink-0 text-ink-muted transition-all duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-accent" aria-hidden />
      </div>
    </motion.article>
  );
}

export function SolutionCard({
  eyebrow,
  title,
  summary,
  href,
  metrics,
  className,
}: {
  eyebrow: string;
  title: string;
  summary: string;
  href: string;
  metrics?: Array<{ label: string; value: string }>;
  className?: string;
}) {
  return (
    <article className={cn("group relative overflow-hidden rounded-lg border border-line bg-gradient-to-br from-surface to-bg p-8", className)}>
      <div aria-hidden className="pointer-events-none absolute -right-24 -top-24 size-64 rounded-full bg-primary/20 blur-3xl" />
      <Badge tone="accent">{eyebrow}</Badge>
      <h3 className="relative mt-6 max-w-md text-display-sm text-ink">
        <Link to={href} className="after:absolute after:inset-0 after:content-['']">
          {title}
        </Link>
      </h3>
      <p className="relative mt-3 max-w-lg text-sm leading-relaxed text-ink-secondary">{summary}</p>
      {metrics?.length ? (
        <dl className="relative mt-8 grid grid-cols-2 gap-4 border-t border-line pt-6 sm:grid-cols-3">
          {metrics.map((m) => (
            <div key={m.label}>
              <dt className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted">{m.label}</dt>
              <dd className="mt-1 text-sm text-ink">{m.value}</dd>
            </div>
          ))}
        </dl>
      ) : null}
      <span className="relative mt-7 inline-flex items-center gap-1.5 text-sm text-accent">
        Explore the workflow
        <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-1" aria-hidden />
      </span>
    </article>
  );
}

export function IndustryCard({
  title,
  summary,
  href,
  image,
  className,
}: {
  title: string;
  summary: string;
  href: string;
  image: { src: string; alt: string; blurDataUrl?: string };
  className?: string;
}) {
  return (
    <article className={cn("group relative isolate overflow-hidden rounded-lg border border-line", className)}>
      <div className="relative aspect-[4/3] overflow-hidden">
        <img
          src={image.src}
          alt={image.alt}
          loading="lazy"
          decoding="async"
          className="size-full object-cover transition-transform duration-[900ms] ease-smooth group-hover:scale-[1.04]"
          style={image.blurDataUrl ? { backgroundImage: `url(${image.blurDataUrl})`, backgroundSize: "cover" } : undefined}
        />
        <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-bg via-bg/50 to-transparent" />
      </div>
      <div className="absolute inset-x-0 bottom-0 p-6">
        <h3 className="text-lg font-medium text-ink">
          <Link to={href} className="after:absolute after:inset-0 after:content-['']">
            {title}
          </Link>
        </h3>
        <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-ink-secondary">{summary}</p>
        <span className="mt-3 inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-accent opacity-0 transition-opacity duration-300 group-hover:opacity-100">
          View industry <ArrowRight className="size-3" aria-hidden />
        </span>
      </div>
    </article>
  );
}

export function CaseStudyCard({
  slug,
  title,
  category,
  industry,
  problem,
  image,
  status,
  large,
  className,
}: {
  slug: string;
  title: string;
  category: string;
  industry: string;
  problem: string;
  image: { src: string; alt: string; blurDataUrl?: string };
  status: string;
  large?: boolean;
  className?: string;
}) {
  return (
    <article className={cn("group relative flex flex-col overflow-hidden rounded-lg border border-line bg-surface", className)}>
      <div className={cn("relative overflow-hidden", large ? "min-h-[260px] flex-1" : "aspect-[16/11]")}>
        <img
          src={image.src}
          alt={image.alt}
          loading="lazy"
          decoding="async"
          className="absolute inset-0 size-full object-cover transition-transform duration-[1000ms] ease-smooth group-hover:scale-[1.03]"
        />
        <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-surface via-surface/20 to-transparent" />
        <div className="absolute left-4 top-4">
          <Badge tone="warning">{status}</Badge>
        </div>
      </div>
      <div className={cn("relative shrink-0", large ? "p-7 md:p-8" : "p-6")}>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[10px] uppercase tracking-[0.14em] text-ink-muted">
          <span className="text-accent">{category}</span>
          <span aria-hidden>·</span>
          <span>{industry}</span>
        </div>
        <h3 className={cn("mt-3 font-medium tracking-[-0.015em] text-ink", large ? "text-2xl md:text-[28px]" : "text-lg")}>
          <Link to={`/case-studies/${slug}`} className="after:absolute after:inset-0 after:content-['']">
            {title}
          </Link>
        </h3>
        <p className="mt-2.5 max-w-xl text-sm leading-relaxed text-ink-secondary">{problem}</p>
        <span className="mt-5 inline-flex items-center gap-1.5 text-sm text-ink transition-colors group-hover:text-accent">
          Read the case study <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-1" aria-hidden />
        </span>
      </div>
    </article>
  );
}

export function ArticleCard({
  slug,
  title,
  excerpt,
  category,
  readingTime,
  date,
  image,
  featured,
  className,
}: {
  slug: string;
  title: string;
  excerpt: string;
  category: string;
  readingTime: string;
  date: string;
  image?: { src: string; alt: string };
  featured?: boolean;
  className?: string;
}) {
  return (
    <article className={cn("group relative flex flex-col", featured && "md:grid md:grid-cols-2 md:items-center md:gap-8", className)}>
      {image ? (
        <div className={cn("overflow-hidden rounded-lg border border-line", featured ? "aspect-[16/10]" : "aspect-[16/9]")}>
          <img
            src={image.src}
            alt={image.alt}
            loading="lazy"
            decoding="async"
            className="size-full object-cover transition-transform duration-[900ms] ease-smooth group-hover:scale-[1.03]"
          />
        </div>
      ) : null}
      <div className={cn(image ? "mt-5" : "border-t border-line pt-5", featured && "md:mt-0 md:border-t-0 md:pt-0")}>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[10px] uppercase tracking-[0.14em] text-ink-muted">
          <span className="text-accent">{category}</span>
          <span aria-hidden>·</span>
          <time dateTime={date}>{new Date(date).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}</time>
          <span aria-hidden>·</span>
          <span>{readingTime}</span>
        </div>
        <h3 className={cn("mt-3 font-medium leading-snug tracking-[-0.015em] text-ink", featured ? "text-2xl md:text-3xl" : "text-lg")}>
          <Link to={`/insights/${slug}`} className="after:absolute after:inset-0 after:content-['']">
            {title}
          </Link>
        </h3>
        <p className="mt-2.5 text-sm leading-relaxed text-ink-secondary">{excerpt}</p>
      </div>
    </article>
  );
}

/**
 * TestimonialCard exists for verified, attributable client quotes only.
 * It is intentionally unused on the public site until quotes are cleared for
 * publication — see docs/CONTENT-GOVERNANCE.md.
 */
export function TestimonialCard({
  quote,
  name,
  role,
  company,
  verified,
  className,
}: {
  quote: string;
  name: string;
  role: string;
  company: string;
  verified: boolean;
  className?: string;
}) {
  return (
    <figure className={cn("rounded-lg border border-line bg-surface p-7", className)}>
      <Quote className="size-5 text-accent" aria-hidden />
      <blockquote className="mt-4 text-base leading-relaxed text-ink">“{quote}”</blockquote>
      <figcaption className="mt-6 flex items-center justify-between gap-4 border-t border-line pt-4">
        <div>
          <p className="text-sm text-ink">{name}</p>
          <p className="mt-0.5 text-xs text-ink-muted">
            {role}, {company}
          </p>
        </div>
        <Badge tone={verified ? "success" : "warning"}>{verified ? "Verified" : "Unverified"}</Badge>
      </figcaption>
    </figure>
  );
}

export function LogoCloud({
  title,
  logos,
  note,
  className,
}: {
  title: string;
  logos: string[];
  note?: string;
  className?: string;
}) {
  return (
    <div className={cn("rounded-lg border border-line bg-surface/50 p-8", className)}>
      <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-ink-muted">{title}</p>
      <ul className="mt-6 grid grid-cols-2 gap-x-6 gap-y-5 sm:grid-cols-3 lg:grid-cols-5">
        {logos.map((logo) => (
          <li key={logo} className="flex items-center gap-2 text-sm text-ink-secondary">
            <span aria-hidden className="grid size-6 place-items-center rounded-xs border border-line font-mono text-[10px] text-accent">
              {logo.slice(0, 2).toUpperCase()}
            </span>
            {logo}
          </li>
        ))}
      </ul>
      {note ? <p className="mt-6 border-t border-line pt-4 text-xs leading-relaxed text-ink-muted">{note}</p> : null}
    </div>
  );
}

/**
 * StatsSection renders only numbers the business can stand behind.
 * Client performance metrics require written verification before publication.
 */
export function StatsSection({
  items,
  note,
  className,
}: {
  items: Array<{ value: string; label: string; detail?: string }>;
  note?: string;
  className?: string;
}) {
  return (
    <div className={cn("border-y border-line", className)}>
      <dl className="grid grid-cols-2 divide-x divide-line lg:grid-cols-4">
        {items.map((item, i) => (
          <div key={item.label} className={cn("px-6 py-8", i % 2 === 1 && "border-l-0", i > 0 && "border-t border-line lg:border-t-0")}>
            <dt className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-muted">{item.label}</dt>
            <dd className="mt-3 text-display-sm tabular-nums text-ink">{item.value}</dd>
            {item.detail ? <p className="mt-2 text-xs leading-relaxed text-ink-secondary">{item.detail}</p> : null}
          </div>
        ))}
      </dl>
      {note ? <p className="border-t border-line px-6 py-3 font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted">{note}</p> : null}
    </div>
  );
}

export function CTASection({
  headline,
  body,
  primary,
  secondary,
  className,
}: {
  headline: string;
  body: string;
  primary: ReactNode;
  secondary?: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("relative overflow-hidden border-y border-line bg-surface/40", className)}>
      <div aria-hidden className="pointer-events-none absolute inset-0 opacity-[0.35]" style={{ backgroundImage: "radial-gradient(600px 300px at 20% 0%, rgba(0,122,116,0.35), transparent 70%)" }} />
      <div className="relative mx-auto flex w-full max-w-container flex-col items-start gap-8 px-6 py-20 md:flex-row md:items-end md:justify-between md:px-8">
        <div className="max-w-2xl">
          <h2 className="text-display-lg text-ink">{headline}</h2>
          <p className="mt-4 max-w-xl text-body-lg text-ink-secondary">{body}</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {primary}
          {secondary}
        </div>
      </div>
    </section>
  );
}
