import { motion, useReducedMotion, useScroll, useSpring, useTransform, type Variants } from "framer-motion";
import { Fragment, useRef, type ReactNode } from "react";
import { cn } from "../lib/cn";

const EASE = [0.22, 1, 0.36, 1] as const;

/** Scroll-triggered reveal. Fires once, respects prefers-reduced-motion. */
export function Reveal({
  children,
  delay = 0,
  y = 18,
  className,
  as = "div",
}: {
  children: ReactNode;
  delay?: number;
  y?: number;
  className?: string;
  as?: "div" | "li" | "section" | "article" | "span";
}) {
  const reduced = useReducedMotion();
  const Comp = motion[as];
  return (
    <Comp
      className={className}
      initial={reduced ? false : { opacity: 0, y }}
      whileInView={reduced ? undefined : { opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-80px" }}
      transition={{ duration: 0.6, delay, ease: EASE }}
    >
      {children}
    </Comp>
  );
}

export function Stagger({ children, className, gap = 0.07 }: { children: ReactNode; className?: string; gap?: number }) {
  const reduced = useReducedMotion();
  const container: Variants = { hidden: {}, show: { transition: { staggerChildren: reduced ? 0 : gap } } };
  return (
    <motion.div className={className} variants={container} initial="hidden" whileInView="show" viewport={{ once: true, margin: "-60px" }}>
      {children}
    </motion.div>
  );
}

export const staggerItem: Variants = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0, transition: { duration: 0.55, ease: EASE } },
};

export function StaggerItem({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <motion.div variants={staggerItem} className={className}>
      {children}
    </motion.div>
  );
}

/** Editorial word-by-word headline reveal. Keeps a single accessible text node. */
export function AnimatedText({
  text,
  className,
  as: As = "h1",
  delay = 0,
  highlight,
}: {
  text: string;
  className?: string;
  as?: "h1" | "h2" | "h3" | "p";
  delay?: number;
  highlight?: string;
}) {
  const reduced = useReducedMotion();
  const words = text.split(" ");
  if (reduced) {
    return (
      <As className={className}>
        {words.map((w, i) => (
          <span key={i} className={highlight && w.includes(highlight) ? "text-accent" : undefined}>
            {w}{" "}
          </span>
        ))}
      </As>
    );
  }
  return (
    <As className={className} aria-label={text}>
      {words.map((word, i) => (
        <Fragment key={`${word}-${i}`}>
          <span className="inline-block overflow-hidden pb-[0.08em] align-bottom" aria-hidden>
            <motion.span
              className={cn("inline-block", highlight && word.includes(highlight) && "text-accent")}
              initial={{ y: "110%" }}
              animate={{ y: 0 }}
              transition={{ duration: 0.7, delay: delay + i * 0.045, ease: EASE }}
            >
              {word}
            </motion.span>
          </span>
          {/* A real space between the inline-block word wrappers: wrapping is unchanged,
              and the DOM text stays copy-pasteable and matchable (no non-breaking spaces). */}
          {i < words.length - 1 ? " " : null}
        </Fragment>
      ))}
    </As>
  );
}

/** Image with clip reveal + blur-up placeholder. Requires width/height to avoid CLS. */
export function ImageReveal({
  src,
  alt,
  width,
  height,
  blurDataUrl,
  className,
  imgClassName,
  priority,
  sizes = "100vw",
  overlay = true,
}: {
  src: string;
  alt: string;
  width: number;
  height: number;
  blurDataUrl?: string;
  className?: string;
  imgClassName?: string;
  priority?: boolean;
  sizes?: string;
  overlay?: boolean;
}) {
  const reduced = useReducedMotion();
  return (
    <motion.div
      className={cn("relative overflow-hidden bg-surface-elevated", className)}
      initial={reduced ? false : { clipPath: "inset(12% 6% 12% 6% round 12px)", opacity: 0.4 }}
      whileInView={reduced ? undefined : { clipPath: "inset(0% 0% 0% 0% round 12px)", opacity: 1 }}
      viewport={{ once: true, margin: "-10%" }}
      transition={{ duration: 0.9, ease: EASE }}
      style={
        blurDataUrl
          ? { backgroundImage: `url(${blurDataUrl})`, backgroundSize: "cover", backgroundPosition: "center" }
          : undefined
      }
    >
      <img
        src={src}
        alt={alt}
        width={width}
        height={height}
        sizes={sizes}
        loading={priority ? "eager" : "lazy"}
        decoding="async"
        fetchPriority={priority ? "high" : "auto"}
        className={cn("size-full object-cover transition-transform duration-[900ms] ease-smooth", imgClassName)}
      />
      {overlay ? (
        <div aria-hidden className="pointer-events-none absolute inset-0 bg-gradient-to-t from-bg/70 via-bg/10 to-transparent" />
      ) : null}
    </motion.div>
  );
}

/** Subtle vertical parallax for editorial imagery. */
export function Parallax({ children, strength = 40, className }: { children: ReactNode; strength?: number; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const y = useSpring(useTransform(scrollYProgress, [0, 1], [strength, -strength]), { stiffness: 120, damping: 30 });
  return (
    <div ref={ref} className={cn("will-change-transform", className)}>
      <motion.div style={reduced ? undefined : { y }}>{children}</motion.div>
    </div>
  );
}

/** Thin reading-progress bar used on article pages. */
export function ScrollProgress() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 140, damping: 30 });
  return (
    <motion.div
      aria-hidden
      style={{ scaleX }}
      className="fixed inset-x-0 top-0 z-50 h-px origin-left bg-accent"
    />
  );
}
