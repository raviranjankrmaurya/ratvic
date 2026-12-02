import { useEffect } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { Navbar, Footer, PrimaryButton, SecondaryButton } from "@ratvic/ui";
import { primaryNav, footerColumns, footerStatement, site } from "@/content/site";

function ScrollToTop() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (hash) {
      const el = document.querySelector(hash);
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "start" });
        return;
      }
    }
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
  }, [pathname, hash]);
  return null;
}

export function SiteLayout() {
  return (
    <div className="flex min-h-dvh flex-col bg-bg">
      <ScrollToTop />
      <Navbar
        items={primaryNav}
        actions={<SecondaryButton size="sm" href="/contact">Contact</SecondaryButton>}
        cta={<PrimaryButton size="sm" href="/book-consultation">Book a consultation</PrimaryButton>}
      />
      <main id="main" className="flex-1">
        <Outlet />
      </main>
      <Footer
        columns={footerColumns.map((c) => ({ title: c.title, links: c.links.map((l) => ({ ...l })) }))}
        contact={{ address: site.address, email: site.email, phone: site.phone }}
        social={site.social.map((s) => ({ ...s }))}
        legal={[
          { label: "Privacy policy", to: "/privacy" },
          { label: "Terms & conditions", to: "/terms" },
        ]}
        statement={footerStatement}
      />
    </div>
  );
}
