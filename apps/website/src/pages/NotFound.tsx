import { Container, Eyebrow, PrimaryButton, SecondaryButton } from "@ratvic/ui";
import { Link } from "react-router-dom";
import { usePageMeta } from "@/lib/seo";

const links = [
  { label: "Services", to: "/services" },
  { label: "Invoice & PO reconciliation", to: "/solutions/invoice-po-reconciliation" },
  { label: "Case studies", to: "/case-studies" },
  { label: "Insights", to: "/insights" },
];

export default function NotFound() {
  usePageMeta({ title: "Page not found", description: "That page does not exist on ratvic.com.", path: "/404", noindex: true });
  return (
    <section className="relative overflow-hidden">
      <Container className="flex min-h-[70vh] flex-col justify-center py-24">
        <Eyebrow>404</Eyebrow>
        <h1 className="mt-5 max-w-2xl text-display-lg text-ink">That page does not exist.</h1>
        <p className="mt-4 max-w-lg text-body-lg text-ink-secondary">
          The link may be out of date, or the page may have moved. Here is where most people are heading.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <PrimaryButton href="/">Back to home</PrimaryButton>
          <SecondaryButton href="/contact">Report a broken link</SecondaryButton>
        </div>
        <ul className="mt-12 grid max-w-2xl gap-2 border-t border-line pt-6 sm:grid-cols-2">
          {links.map((l) => (
            <li key={l.to}>
              <Link to={l.to} className="text-sm text-ink-secondary hover:text-ink">
                {l.label}
              </Link>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}
