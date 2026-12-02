import type { ReactNode } from "react";
import { Breadcrumb, Container, Eyebrow, GridBackdrop, AnimatedText } from "@ratvic/ui";

/** Shared editorial page opener used by every inner page. */
export function PageHero({
  eyebrow,
  title,
  intro,
  breadcrumb,
  actions,
  meta,
  compact,
}: {
  eyebrow: string;
  title: string;
  intro?: string;
  breadcrumb: Array<{ label: string; to?: string }>;
  actions?: ReactNode;
  meta?: ReactNode;
  compact?: boolean;
}) {
  return (
    <section className="relative overflow-hidden border-b border-line">
      <GridBackdrop />
      <Container className={compact ? "relative pb-14 pt-10" : "relative pb-20 pt-10 md:pb-24"}>
        <Breadcrumb items={breadcrumb} />
        <div className="mt-10 max-w-4xl">
          <Eyebrow>{eyebrow}</Eyebrow>
          <AnimatedText as="h1" text={title} className="mt-5 text-display-lg text-ink" />
          {intro ? <p className="mt-6 max-w-2xl text-body-lg text-ink-secondary">{intro}</p> : null}
          {actions ? <div className="mt-9 flex flex-wrap items-center gap-3">{actions}</div> : null}
          {meta ? <div className="mt-10">{meta}</div> : null}
        </div>
      </Container>
    </section>
  );
}
