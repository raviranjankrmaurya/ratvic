import { Container, CTASection, IndustryCard, PrimaryButton, Reveal, SecondaryButton, Section, SectionHeading } from "@ratvic/ui";
import { PageHero } from "@/components/PageHero";
import { usePageMeta } from "@/lib/seo";
import { img } from "@/lib/images";
import { industries } from "@/content/industries";

export default function Industries() {
  usePageMeta({
    title: "Industries",
    description:
      "RATVIC works in manufacturing, export and supply chain, financial operations, logistics and professional services — where documents, rules and money meet.",
    path: "/industries",
  });

  return (
    <>
      <PageHero
        eyebrow="Industries"
        title="Five industries where paperwork decides the outcome."
        intro="We choose industries by the shape of their problem, not the size of their logo wall: document-heavy operations with rules, approvals and a cost of error."
        breadcrumb={[{ label: "Industries" }]}
        actions={
          <>
            <PrimaryButton href="/book-consultation">Book a consultation</PrimaryButton>
            <SecondaryButton href="/solutions">See the solution</SecondaryButton>
          </>
        }
      />

      <Section>
        <Container>
          <div className="grid gap-4 md:grid-cols-2">
            {industries.map((industry, i) => (
              <Reveal key={industry.slug} delay={i * 0.05}>
                <IndustryCard
                  title={industry.title}
                  summary={industry.summary}
                  href={`/industries/${industry.slug}`}
                  image={img(industry.image, 1600)}
                  className="h-full"
                />
              </Reveal>
            ))}
            <Reveal delay={0.2}>
              <div className="flex h-full flex-col justify-between rounded-lg border border-dashed border-line bg-surface/40 p-8">
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-ink-muted">Not listed?</p>
                  <h3 className="mt-4 text-display-sm text-ink">The pattern travels.</h3>
                  <p className="mt-3 text-sm leading-relaxed text-ink-secondary">
                    If your operation runs on documents, rules and approvals, the architecture applies — insurance claims,
                    healthcare billing, public sector procurement. We will tell you if it does not.
                  </p>
                </div>
                <PrimaryButton href="/contact" className="mt-8 self-start">
                  Describe your process
                </PrimaryButton>
              </div>
            </Reveal>
          </div>
        </Container>
      </Section>

      <Section className="border-t border-line bg-surface/20">
        <Container>
          <SectionHeading
            eyebrow="Common ground"
            title="Four problems every one of these industries shares."
          />
          <div className="mt-12 grid gap-px overflow-hidden rounded-lg border border-line bg-line sm:grid-cols-2 lg:grid-cols-4">
            {[
              { title: "Documents disagree", body: "The PO, the receipt and the invoice describe the same event three different ways." },
              { title: "Rules live in people", body: "Tolerances and approval limits exist in a manager's memory, not in a system." },
              { title: "Exceptions arrive late", body: "Problems surface at month-end or at the port, when fixing them costs most." },
              { title: "Evidence is missing", body: "The decision was made, but the reasoning is in an email thread nobody can find." },
            ].map((item) => (
              <div key={item.title} className="bg-surface p-6">
                <h3 className="text-[15px] text-ink">{item.title}</h3>
                <p className="mt-2 text-[13px] leading-relaxed text-ink-secondary">{item.body}</p>
              </div>
            ))}
          </div>
        </Container>
      </Section>

      <CTASection
        headline="Let's build something intelligent."
        body="Tell us which industry you operate in and which process hurts. We will bring the relevant reference architecture."
        primary={<PrimaryButton size="lg" href="/book-consultation">Start a Conversation</PrimaryButton>}
        secondary={<SecondaryButton size="lg" href="/case-studies">See our work</SecondaryButton>}
      />
    </>
  );
}
