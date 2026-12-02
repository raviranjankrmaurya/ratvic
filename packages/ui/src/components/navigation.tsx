import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ChevronDown, ChevronRight, Menu, X } from "lucide-react";
import { cn } from "../lib/cn";

export type MegaItem = { label: string; to: string; description?: string; badge?: string };
export type MegaColumn = { title: string; items: MegaItem[] };
export type NavItem = {
  label: string;
  to: string;
  mega?: MegaColumn[];
  featured?: { title: string; body: string; to: string; cta: string };
};

export function Wordmark({ className, compact }: { className?: string; compact?: boolean }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <svg viewBox="0 0 32 32" className="size-7 shrink-0" role="img" aria-label="RATVIC">
        <rect x="1" y="1" width="30" height="30" rx="7" fill="#141A20" stroke="#26313B" />
        <path d="M9 23V9h7.2c3.1 0 5 1.8 5 4.5 0 2-1.1 3.5-3 4.2L22 23h-3.4l-3.4-4.8h-3V23H9Zm3.2-7.3h3.8c1.4 0 2.2-.7 2.2-1.9s-.8-1.9-2.2-1.9h-3.8v3.8Z" fill="#E8EDF2" />
        <circle cx="23.5" cy="9.5" r="2.2" fill="#3DDC97" />
      </svg>
      {!compact ? (
        <span className="text-[15px] font-semibold tracking-[0.16em] text-ink">RATVIC</span>
      ) : null}
    </span>
  );
}

export function Navbar({
  items,
  actions,
  cta,
}: {
  items: NavItem[];
  actions?: ReactNode;
  cta?: ReactNode;
}) {
  const [openMega, setOpenMega] = useState<string | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const location = useLocation();
  const closeTimer = useRef<number | undefined>(undefined);
  const reduced = useReducedMotion();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setOpenMega(null);
    setMobileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpenMega(null);
        setMobileOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileOpen]);

  const scheduleClose = () => {
    window.clearTimeout(closeTimer.current);
    closeTimer.current = window.setTimeout(() => setOpenMega(null), 140);
  };
  const cancelClose = () => window.clearTimeout(closeTimer.current);

  return (
    <header
      className={cn(
        "sticky top-0 z-40 w-full border-b transition-colors duration-300",
        scrolled || openMega ? "border-line bg-bg/85 backdrop-blur-xl" : "border-transparent bg-transparent",
      )}
      onMouseLeave={scheduleClose}
    >
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-50 focus:rounded-sm focus:bg-accent focus:px-3 focus:py-2 focus:text-sm focus:font-medium focus:text-[#06110d]"
      >
        Skip to content
      </a>
      <div className="mx-auto flex h-[72px] w-full max-w-container items-center justify-between gap-6 px-6 md:px-8">
        <Link to="/" aria-label="RATVIC home" className="shrink-0">
          <Wordmark />
        </Link>

        <nav aria-label="Primary" className="hidden items-center gap-1 lg:flex">
          {items.map((item) => {
            const hasMega = Boolean(item.mega?.length);
            const isOpen = openMega === item.label;
            return (
              <div key={item.label} className="relative" onMouseEnter={() => { cancelClose(); if (hasMega) setOpenMega(item.label); }}>
                {hasMega ? (
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    aria-haspopup="true"
                    onClick={() => setOpenMega(isOpen ? null : item.label)}
                    onFocus={() => setOpenMega(item.label)}
                    className={cn(
                      "flex items-center gap-1.5 rounded-sm px-3 py-2 text-sm transition-colors",
                      isOpen ? "text-ink" : "text-ink-secondary hover:text-ink",
                    )}
                  >
                    {item.label}
                    <ChevronDown className={cn("size-3.5 transition-transform duration-200", isOpen && "rotate-180")} aria-hidden />
                  </button>
                ) : (
                  <NavLink
                    to={item.to}
                    className={({ isActive }) =>
                      cn("block rounded-sm px-3 py-2 text-sm transition-colors", isActive ? "text-ink" : "text-ink-secondary hover:text-ink")
                    }
                  >
                    {item.label}
                  </NavLink>
                )}

                <AnimatePresence>
                  {hasMega && isOpen ? (
                    <MegaMenu
                      item={item}
                      onNavigate={() => setOpenMega(null)}
                      reduced={Boolean(reduced)}
                    />
                  ) : null}
                </AnimatePresence>
              </div>
            );
          })}
        </nav>

        <div className="hidden items-center gap-3 lg:flex">
          {actions}
          {cta}
        </div>

        <button
          type="button"
          className="inline-flex items-center gap-2 rounded-sm border border-line px-3 py-2 text-sm text-ink lg:hidden"
          aria-expanded={mobileOpen}
          aria-controls="mobile-navigation"
          onClick={() => setMobileOpen((v) => !v)}
        >
          {mobileOpen ? <X className="size-4" aria-hidden /> : <Menu className="size-4" aria-hidden />}
          Menu
        </button>
      </div>

      <AnimatePresence>
        {mobileOpen ? (
          <MobileNavigation id="mobile-navigation" items={items} cta={cta} onClose={() => setMobileOpen(false)} />
        ) : null}
      </AnimatePresence>
    </header>
  );
}

function MegaMenu({ item, onNavigate, reduced }: { item: NavItem; onNavigate: () => void; reduced: boolean }) {
  return (
    <motion.div
      initial={reduced ? false : { opacity: 0, y: -6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={reduced ? undefined : { opacity: 0, y: -6 }}
      transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
      className="absolute left-0 top-[calc(100%+8px)] z-50 w-[min(94vw,880px)] overflow-hidden rounded-lg border border-line bg-surface/95 shadow-lg backdrop-blur-xl"
    >
      <div className="grid grid-cols-1 gap-x-8 gap-y-6 p-7 md:grid-cols-3">
        {item.mega?.map((col) => (
          <div key={col.title}>
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-ink-muted">{col.title}</p>
            <ul className="mt-3 space-y-0.5">
              {col.items.map((link) => (
                <li key={link.to}>
                  <Link
                    to={link.to}
                    onClick={onNavigate}
                    className="group flex items-start justify-between gap-3 rounded-sm px-2 py-2 transition-colors hover:bg-surface-elevated"
                  >
                    <span>
                      <span className="block text-sm text-ink">{link.label}</span>
                      {link.description ? (
                        <span className="mt-0.5 block text-xs leading-relaxed text-ink-muted">{link.description}</span>
                      ) : null}
                    </span>
                    <ChevronRight className="mt-1 size-3.5 shrink-0 text-ink-muted opacity-0 transition-opacity group-hover:opacity-100" aria-hidden />
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
        {item.featured ? (
          <div className="md:col-span-1 md:border-l md:border-line md:pl-8">
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-accent">Featured</p>
            <p className="mt-3 text-sm font-medium text-ink">{item.featured.title}</p>
            <p className="mt-2 text-xs leading-relaxed text-ink-secondary">{item.featured.body}</p>
            <Link
              to={item.featured.to}
              onClick={onNavigate}
              className="mt-4 inline-flex items-center gap-1.5 text-xs text-accent hover:underline"
            >
              {item.featured.cta}
              <ChevronRight className="size-3" aria-hidden />
            </Link>
          </div>
        ) : null}
      </div>
    </motion.div>
  );
}

function MobileNavigation({
  id,
  items,
  cta,
  onClose,
}: {
  id: string;
  items: NavItem[];
  cta?: ReactNode;
  onClose: () => void;
}) {
  const [expanded, setExpanded] = useState<string | null>(null);
  return (
    <motion.div
      id={id}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.18 }}
      className="fixed inset-x-0 top-[72px] z-40 h-[calc(100dvh-72px)] overflow-y-auto border-t border-line bg-bg/98 backdrop-blur-xl lg:hidden"
    >
      <nav aria-label="Mobile" className="mx-auto max-w-container px-6 py-6">
        <ul className="divide-y divide-line">
          {items.map((item) => {
            const hasMega = Boolean(item.mega?.length);
            const isOpen = expanded === item.label;
            return (
              <li key={item.label} className="py-1">
                {hasMega ? (
                  <>
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setExpanded(isOpen ? null : item.label)}
                      className="flex w-full items-center justify-between py-3.5 text-left text-base text-ink"
                    >
                      {item.label}
                      <ChevronDown className={cn("size-4 text-ink-muted transition-transform", isOpen && "rotate-180")} aria-hidden />
                    </button>
                    {isOpen ? (
                      <ul className="mb-3 space-y-3 border-l border-line pl-4">
                        <li>
                          <Link to={item.to} onClick={onClose} className="text-sm text-accent">
                            {item.label} overview
                          </Link>
                        </li>
                        {item.mega?.flatMap((col) =>
                          col.items.map((link) => (
                            <li key={`${col.title}-${link.to}`}>
                              <Link to={link.to} onClick={onClose} className="block text-sm text-ink-secondary">
                                {link.label}
                              </Link>
                            </li>
                          )),
                        )}
                      </ul>
                    ) : null}
                  </>
                ) : (
                  <Link to={item.to} onClick={onClose} className="block py-3.5 text-base text-ink">
                    {item.label}
                  </Link>
                )}
              </li>
            );
          })}
        </ul>
        <div className="mt-6 space-y-3" onClick={onClose}>
          {cta}
        </div>
      </nav>
    </motion.div>
  );
}

/* ------------------------------------------------------------------ footer */

export type FooterColumn = { title: string; links: Array<{ label: string; to: string; external?: boolean }> };

export function Footer({
  columns,
  contact,
  social,
  legal,
  statement,
}: {
  columns: FooterColumn[];
  contact: { address: string; email: string; phone: string };
  social: Array<{ label: string; href: string }>;
  legal: Array<{ label: string; to: string }>;
  statement?: string;
}) {
  return (
    <footer className="border-t border-line bg-bg">
      <div className="mx-auto w-full max-w-container px-6 py-16 md:px-8">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-[1.4fr_2.6fr]">
          <div>
            <Wordmark />
            <p className="mt-5 max-w-xs text-sm leading-relaxed text-ink-secondary">
              Governed AI operations infrastructure. We design, integrate and operate intelligent systems that move business operations forward.
            </p>
            <p className="mt-6 font-mono text-[10px] uppercase tracking-[0.18em] text-ink-muted">Build. Integrate. Automate. Govern.</p>
            <div className="mt-8 space-y-1.5 text-sm text-ink-secondary">
              <p>{contact.address}</p>
              <p>
                <a className="hover:text-ink" href={`mailto:${contact.email}`}>
                  {contact.email}
                </a>
              </p>
              <p className="font-mono text-xs text-ink-muted">{contact.phone}</p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-8 sm:grid-cols-4">
            {columns.map((col) => (
              <div key={col.title}>
                <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-ink-muted">{col.title}</p>
                <ul className="mt-4 space-y-2.5">
                  {col.links.map((link) => (
                    <li key={link.label}>
                      {link.external ? (
                        <a href={link.to} className="text-sm text-ink-secondary transition-colors hover:text-ink" rel="noreferrer noopener" target="_blank">
                          {link.label}
                        </a>
                      ) : (
                        <Link to={link.to} className="text-sm text-ink-secondary transition-colors hover:text-ink">
                          {link.label}
                        </Link>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        {statement ? <p className="mt-14 max-w-3xl border-t border-line pt-6 text-xs leading-relaxed text-ink-muted">{statement}</p> : null}

        <div className="mt-8 flex flex-col gap-4 border-t border-line pt-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="font-mono text-[11px] text-ink-muted">© {new Date().getFullYear()} RATVIC. All rights reserved.</p>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            {legal.map((l) => (
              <Link key={l.label} to={l.to} className="text-xs text-ink-muted transition-colors hover:text-ink">
                {l.label}
              </Link>
            ))}
            {social.map((s) => (
              <a key={s.label} href={s.href} target="_blank" rel="noreferrer noopener" className="text-xs text-ink-muted transition-colors hover:text-ink">
                {s.label}
              </a>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}

/* -------------------------------------------------------------- breadcrumb */

export function Breadcrumb({ items }: { items: Array<{ label: string; to?: string }> }) {
  return (
    <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 font-mono text-[11px] uppercase tracking-[0.12em] text-ink-muted">
      <Link to="/" className="transition-colors hover:text-ink">
        Home
      </Link>
      {items.map((item, i) => (
        <span key={`${item.label}-${i}`} className="flex items-center gap-2">
          <span aria-hidden>/</span>
          {item.to ? (
            <Link to={item.to} className="transition-colors hover:text-ink">
              {item.label}
            </Link>
          ) : (
            <span className="text-ink-secondary" aria-current="page">
              {item.label}
            </span>
          )}
        </span>
      ))}
    </nav>
  );
}

/* -------------------------------------------------------------------- tabs */

export function Tabs({
  tabs,
  value,
  onChange,
  className,
}: {
  tabs: Array<{ id: string; label: string; count?: number }>;
  value: string;
  onChange: (id: string) => void;
  className?: string;
}) {
  const id = useId();
  return (
    <div role="tablist" aria-label="Filter" className={cn("flex flex-wrap gap-1.5 border-b border-line pb-3", className)}>
      {tabs.map((tab) => {
        const active = tab.id === value;
        return (
          <button
            key={tab.id}
            role="tab"
            id={`${id}-tab-${tab.id}`}
            aria-selected={active}
            aria-controls={`${id}-panel`}
            onClick={() => onChange(tab.id)}
            className={cn(
              "rounded-sm px-3 py-1.5 text-sm transition-colors",
              active ? "bg-surface-elevated text-ink" : "text-ink-secondary hover:bg-surface hover:text-ink",
            )}
          >
            {tab.label}
            {typeof tab.count === "number" ? <span className="ml-2 font-mono text-[10px] text-ink-muted">{tab.count}</span> : null}
          </button>
        );
      })}
    </div>
  );
}

/* --------------------------------------------------------------- accordion */

export function Accordion({
  items,
  className,
  defaultOpen = 0,
}: {
  items: Array<{ question: string; answer: ReactNode }>;
  className?: string;
  defaultOpen?: number | null;
}) {
  const [open, setOpen] = useState<number | null>(defaultOpen);
  const baseId = useId();
  return (
    <div className={cn("divide-y divide-line border-y border-line", className)}>
      {items.map((item, i) => {
        const isOpen = open === i;
        return (
          <div key={item.question}>
            <h3>
              <button
                type="button"
                aria-expanded={isOpen}
                aria-controls={`${baseId}-panel-${i}`}
                id={`${baseId}-button-${i}`}
                onClick={() => setOpen(isOpen ? null : i)}
                className="flex w-full items-start justify-between gap-6 py-5 text-left"
              >
                <span className="text-base text-ink">{item.question}</span>
                <span aria-hidden className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full border border-line text-ink-secondary">
                  <span className={cn("block transition-transform duration-300", isOpen ? "rotate-45" : "rotate-0")}>+</span>
                </span>
              </button>
            </h3>
            <AnimatePresence initial={false}>
              {isOpen ? (
                <motion.div
                  id={`${baseId}-panel-${i}`}
                  role="region"
                  aria-labelledby={`${baseId}-button-${i}`}
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                  className="overflow-hidden"
                >
                  <div className="pb-6 pr-10 text-sm leading-relaxed text-ink-secondary">{item.answer}</div>
                </motion.div>
              ) : null}
            </AnimatePresence>
          </div>
        );
      })}
    </div>
  );
}
