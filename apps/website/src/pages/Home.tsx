import {
  ArrowRight,
  Bot,
  Boxes,
  Code2,
  Gauge,
  Plug,
  ShieldCheck,
  Workflow,
} from "lucide-react";
import {
  AnimatedText,
  ArticleCard,
  Badge,
  CaseStudyCard,
  Container,
  CTASection,
  DashboardPreview,
  Divider,
  Eyebrow,
  GridBackdrop,
  ImageReveal,
  IndustryCard,
  LogoCloud,
  Parallax,
  PrimaryButton,
  Reveal,
  Section,
  SectionHeading,
  SecondaryButton,
  ServiceCard,
  SolutionCard,
  Stagger,
  StaggerItem,
  StatsSection,
  WorkflowVisualization,
} from "@ratvic/ui";
import { usePageMeta } from "@/lib/seo";
import { img } from "@/lib/images";
import { services } from "@/content/services";
import { industries } from "@/content/industries";
import { caseStudies } from "@/content/caseStudies";
import { articles } from "@/content/articles";
import { reconciliation } from "@/content/solutions";

const capabilityCards = [
  {
    index: "01",
    title: "Artificial Intelligence",
    summary: "Applied AI where it earns its place: reading, classifying and explaining. Never arithmetic, never permissions.",
    href: "/services",
    icon: Bot,
    tags: ["Applied AI", "Evaluation", "Guardrails"],
  },
  ...services.map((s, i) => ({
    index: String(i + 2).padStart(2, "0"),
    title: s.title,
    summary: s.tagline,
    href: `/services/${s.slug}`,
    icon: s.icon,
    tags: s.stack.slice(0, 3),
  })),
];

const principles = [
  { icon: Code2, title: "Engineering-led execution", body: "Architecture, tests and runbooks before launch. If it cannot be maintained, it is not finished." },
  { icon: Gauge, title: "Business-first problem solving", body: "We start with the process and the exception path, not with the model or the framework." },
  { icon: ShieldCheck, title: "Secure AI implementation", body: "Tenant isolation, tool allowlists, prompt-injection defences and server-side permissions on every route." },
  { icon: Workflow, title: "Human-controlled automation", body: "Approval gates are enforced in the API. No agent can release a payment or sign a contract." },
  { icon: Boxes, title: "Measurable operational outcomes", body: "Cycle time, exception age and rework measured from the same tables the workflow writes to." },
  { icon: Plug, title: "Continuous improvement", body: "Evaluation runs, drift alerts and versioned rules, so the system gets better without getting riskier." },
];

export default function Home() {
  usePageMeta({
    title: "RATVIC — Governed AI Operations Infrastructure",
    description:
      "RATVIC designs, integrates and operates intelligent systems that help businesses automate operations, connect workflows and scale with confidence. Build. Integrate. Automate. Govern.",
    path: "/",
  });

  return (
    <>
      {/* ---------------------------------------------------------------- hero */}
      <section className="relative overflow-hidden">
        <GridBackdrop />
        <Container className="relative pb-16 pt-16 md:pb-24 md:pt-24">
          <div className="grid items-center gap-14 lg:grid-cols-[1.02fr_1fr] lg:gap-16">
            <div>
              <Eyebrow>Governed AI operations infrastructure</Eyebrow>
              <AnimatedText
                as="h1"
                text="Intelligence that moves business forward."
                className="mt-6 max-w-[16ch] text-display-xl text-ink"
              />
              <p className="mt-7 max-w-xl text-body-lg text-ink-secondary">
                We design, integrate, and operate intelligent systems that help businesses automate operations, connect
                workflows, and scale with confidence.
              </p>
              <div className="mt-9 flex flex-wrap items-center gap-3">
                <PrimaryButton size="lg" href="/solutions">
                  Explore Solutions
                </PrimaryButton>
                <SecondaryButton size="lg" href="/book-consultation">
                  Book a Consultation
                </SecondaryButton>
              </div>
              <dl className="mt-12 grid max-w-lg grid-cols-3 gap-4 border-t border-line pt-6">
                {[
                  { k: "Matching", v: "Deterministic" },
                  { k: "Approval", v: "Human" },
                  { k: "Record", v: "Auditable" },
                ].map((f) => (
                  <div key={f.k}>
                    <dt className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-muted">{f.k}</dt>
                    <dd className="mt-1 text-sm text-ink">{f.v}</dd>
                  </div>
                ))}
              </dl>
            </div>

            <div className="relative">
              <div aria-hidden className="absolute -inset-6 rounded-xl bg-primary/10 blur-2xl" />
              <Reveal y={26}>
                <DashboardPreview className="relative" />
              </Reveal>
              <p className="mt-3 text-right font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted">
                Original interface composition · demonstration data
              </p>
            </div>
          </div>
        </Container>
      </section>

      {/* --------------------------------------------------------- capabilities */}
      <Section className="border-t border-line">
        <Container>
          <SectionHeading
            eyebrow="01 — Capabilities"
            title="Seven capabilities, one operating discipline."
            description="Each service line stands alone, and they are designed to work together: documents read, rules applied, workflows orchestrated, controls proven."
            actions={<SecondaryButton href="/services">All services</SecondaryButton>}
          />
          <Stagger className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {capabilityCards.map((card) => (
              <StaggerItem key={card.title} className="h-full">
                <ServiceCard {...card} />
              </StaggerItem>
            ))}
          </Stagger>
        </Container>
      </Section>

      {/* -------------------------------------------------------------- product */}
      <Section className="border-t border-line bg-surface/20">
        <Container>
          <SectionHeading
            eyebrow="02 — Flagship solution"
            title="Invoice and purchase order reconciliation, with the working shown."
            description="Purchase order, invoice, extraction, matching, exception, approval. The model reads. The code decides. A person approves."
          />
          <div className="mt-14 grid gap-6 lg:grid-cols-[1.15fr_1fr]">
            <Reveal>
              <SolutionCard
                eyebrow={reconciliation.eyebrow}
                title={reconciliation.title}
                summary={reconciliation.summary}
                href="/solutions/invoice-po-reconciliation"
                metrics={reconciliation.rules}
              />
            </Reveal>
            <Reveal delay={0.08}>
              <WorkflowVisualization steps={reconciliation.steps} className="h-full" />
            </Reveal>
          </div>
        </Container>
      </Section>

      {/* ------------------------------------------------------------ industries */}
      <Section className="border-t border-line">
        <Container>
          <SectionHeading
            eyebrow="03 — Industries"
            title="Built for operations where documents and money meet."
            description="We work where a mismatch has a cost: a blocked payment, a delayed shipment, a production line waiting on a part."
            actions={<SecondaryButton href="/industries">All industries</SecondaryButton>}
          />
          <div className="mt-14 grid gap-4 md:grid-cols-3">
            {industries.slice(0, 2).map((industry, i) => (
              <Reveal key={industry.slug} delay={i * 0.06} className={i === 0 ? "md:col-span-2" : undefined}>
                <IndustryCard
                  title={industry.title}
                  summary={industry.short}
                  href={`/industries/${industry.slug}`}
                  image={img(industry.image, 1600)}
                  className="h-full"
                />
              </Reveal>
            ))}
            <div className="grid gap-4 md:col-span-2 md:grid-cols-3">
              {industries.slice(2).map((industry, i) => (
                <Reveal key={industry.slug} delay={0.1 + i * 0.05}>
                  <IndustryCard
                    title={industry.title}
                    summary={industry.short}
                    href={`/industries/${industry.slug}`}
                    image={img(industry.image, 800)}
                    className="h-full"
                  />
                </Reveal>
              ))}
            </div>
          </div>
        </Container>
      </Section>

      {/* ----------------------------------------------------------- case studies */}
      <Section className="border-t border-line bg-surface/20">
        <Container>
          <SectionHeading
            eyebrow="04 — Selected work"
            title="Concept projects and product demonstrations."
            description="Engineering work we can show and explain. Every record is labelled for what it is — no invented clients, no borrowed logos, no unverified percentages."
            actions={<SecondaryButton href="/case-studies">All case studies</SecondaryButton>}
          />
          <div className="mt-14 grid gap-6 lg:grid-cols-[1.35fr_1fr]">
            <Reveal>
              <CaseStudyCard
                slug={caseStudies[0].slug}
                title={caseStudies[0].title}
                category={caseStudies[0].category}
                industry={caseStudies[0].industry}
                problem={caseStudies[0].summary}
                image={img(caseStudies[0].image, 1600)}
                status={caseStudies[0].status}
                large
                className="h-full"
              />
            </Reveal>
            <div className="grid gap-6">
              {caseStudies.slice(1).map((cs, i) => (
                <Reveal key={cs.slug} delay={0.08 + i * 0.06}>
                  <CaseStudyCard
                    slug={cs.slug}
                    title={cs.title}
                    category={cs.category}
                    industry={cs.industry}
                    problem={cs.summary}
                    image={img(cs.image, 800)}
                    status={cs.status}
                  />
                </Reveal>
              ))}
            </div>
          </div>
        </Container>
      </Section>

      {/* ------------------------------------------------------------ why ratvic */}
      <Section className="border-t border-line">
        <Container>
          <div className="grid gap-14 lg:grid-cols-[1fr_1.1fr] lg:items-start">
            <div className="lg:sticky lg:top-28">
              <SectionHeading
                eyebrow="05 — Why RATVIC"
                title="The unglamorous parts, done properly."
                description="Anyone can connect a model to a form. The difference is in permissions, exception handling, evidence and the ability to turn it off."
              />
              <Parallax strength={26} className="mt-10">
                <ImageReveal {...img("engineering-team", 1600)} className="aspect-[4/3] rounded-lg border border-line" sizes="(min-width: 1024px) 40vw, 100vw" />
              </Parallax>
            </div>
            <ul className="divide-y divide-line border-y border-line">
              {principles.map((p) => (
                <li key={p.title} className="group flex gap-5 py-6">
                  <span className="mt-0.5 grid size-9 shrink-0 place-items-center rounded-sm border border-line bg-surface text-accent transition-colors group-hover:border-accent/40">
                    <p.icon className="size-4" aria-hidden />
                  </span>
                  <div>
                    <h3 className="text-base text-ink">{p.title}</h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-ink-secondary">{p.body}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </Container>
      </Section>

      {/* ------------------------------------------------------------- facts */}
      <Container>
        <StatsSection
          items={[
            { value: "6", label: "Service lines", detail: "From agent design to governance operations." },
            { value: "0", label: "Automated payment releases", detail: "Payments always require a human decision." },
            { value: "4", label: "Applications, one platform", detail: "Website, customer app, console and CRM on shared tokens." },
            { value: "100%", label: "Server-validated approvals", detail: "No approval is accepted from the client alone." },
          ]}
          note="Product design facts — not client performance data"
        />
      </Container>

      {/* --------------------------------------------------------- technologies */}
      <Section>
        <Container>
          <div className="grid gap-10 lg:grid-cols-[1fr_1.2fr] lg:items-center">
            <div>
              <Eyebrow>06 — Technology &amp; integrations</Eyebrow>
              <h2 className="mt-5 text-display-md text-ink">Boring choices where reliability matters.</h2>
              <p className="mt-4 max-w-lg text-sm leading-relaxed text-ink-secondary">
                Java and Spring Boot for the money paths, PostgreSQL for the record, React and TypeScript for the
                interface, Docker for the environment. Models sit behind one internal interface so they can be replaced.
              </p>
              <Divider className="my-8" />
              <div className="flex flex-wrap gap-2">
                {["Deterministic core", "Typed contracts", "Tenant isolation", "Audit by default"].map((t) => (
                  <Badge key={t} tone="accent">
                    {t}
                  </Badge>
                ))}
              </div>
            </div>
            <LogoCloud
              title="Systems we integrate with"
              logos={["SAP", "Oracle ERP", "Tally", "Zoho Books", "PostgreSQL", "Salesforce", "Microsoft 365", "Google Workspace", "Redis", "Resend"]}
              note="Listed because we build against them. No partnership, reseller or certification relationship is implied or claimed."
            />
          </div>
        </Container>
      </Section>

      {/* -------------------------------------------------------------- insights */}
      <Section className="border-t border-line bg-surface/20">
        <Container>
          <SectionHeading
            eyebrow="07 — Insights"
            title="Notes from building governed systems."
            description="Engineering decisions, governance trade-offs and operational lessons — written by the team doing the work."
            actions={<SecondaryButton href="/insights">All insights</SecondaryButton>}
          />
          <div className="mt-14 grid gap-8 md:grid-cols-3">
            {articles.slice(0, 3).map((article, i) => (
              <Reveal key={article.slug} delay={i * 0.06}>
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
        </Container>
      </Section>

      <CTASection
        headline="Let's build something intelligent."
        body="A 45-minute working session: your process, your documents, and an honest view of what can be automated, what should stay human, and what it would take."
        primary={<PrimaryButton size="lg" href="/book-consultation">Start a Conversation</PrimaryButton>}
        secondary={
          <SecondaryButton size="lg" href="/contact">
            Send a brief <ArrowRight className="size-4" aria-hidden />
          </SecondaryButton>
        }
      />
    </>
  );
}
