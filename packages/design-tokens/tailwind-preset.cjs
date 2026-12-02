/**
 * Shared Tailwind preset. Every RATVIC application extends this preset so the
 * design language cannot drift between website, customer app, console and CRM.
 */
module.exports = {
  darkMode: "class",
  theme: {
    container: { center: true, padding: "1.5rem", screens: { "2xl": "1280px" } },
    extend: {
      colors: {
        bg: "rgb(var(--rv-bg-rgb) / <alpha-value>)",
        surface: {
          DEFAULT: "rgb(var(--rv-surface-rgb) / <alpha-value>)",
          elevated: "rgb(var(--rv-surface-elevated-rgb) / <alpha-value>)",
        },
        primary: {
          DEFAULT: "rgb(var(--rv-primary-rgb) / <alpha-value>)",
          hover: "rgb(var(--rv-primary-hover-rgb) / <alpha-value>)",
        },
        accent: {
          DEFAULT: "rgb(var(--rv-accent-rgb) / <alpha-value>)",
          soft: "rgb(var(--rv-accent-rgb) / 0.12)",
        },
        ink: {
          DEFAULT: "rgb(var(--rv-text-rgb) / <alpha-value>)",
          secondary: "rgb(var(--rv-text-secondary-rgb) / <alpha-value>)",
          muted: "rgb(var(--rv-text-muted-rgb) / <alpha-value>)",
        },
        line: {
          DEFAULT: "rgb(var(--rv-border-rgb) / <alpha-value>)",
          strong: "rgb(var(--rv-border-strong-rgb) / <alpha-value>)",
        },
        success: "rgb(var(--rv-success-rgb) / <alpha-value>)",
        warning: "rgb(var(--rv-warning-rgb) / <alpha-value>)",
        error: "rgb(var(--rv-error-rgb) / <alpha-value>)",
      },
      fontFamily: {
        sans: ["var(--rv-font-sans)"],
        mono: ["var(--rv-font-mono)"],
      },
      fontSize: {
        "display-xl": ["clamp(2.75rem, 6vw, 5.25rem)", { lineHeight: "0.98", letterSpacing: "-0.035em", fontWeight: "600" }],
        "display-lg": ["clamp(2.25rem, 4.4vw, 3.75rem)", { lineHeight: "1.03", letterSpacing: "-0.03em", fontWeight: "600" }],
        "display-md": ["clamp(1.875rem, 3.2vw, 2.75rem)", { lineHeight: "1.08", letterSpacing: "-0.025em", fontWeight: "600" }],
        "display-sm": ["clamp(1.5rem, 2.2vw, 1.875rem)", { lineHeight: "1.15", letterSpacing: "-0.02em", fontWeight: "600" }],
        "eyebrow": ["0.6875rem", { lineHeight: "1", letterSpacing: "0.18em", fontWeight: "500" }],
        "body-lg": ["1.125rem", { lineHeight: "1.65", letterSpacing: "-0.011em" }],
      },
      borderRadius: {
        xs: "var(--rv-radius-xs)",
        sm: "var(--rv-radius-sm)",
        DEFAULT: "var(--rv-radius-md)",
        lg: "var(--rv-radius-lg)",
        xl: "var(--rv-radius-xl)",
      },
      boxShadow: {
        sm: "var(--rv-shadow-sm)",
        md: "var(--rv-shadow-md)",
        lg: "var(--rv-shadow-lg)",
      },
      spacing: { section: "clamp(4.5rem, 9vw, 8rem)", gutter: "1.5rem" },
      maxWidth: { container: "1280px", prose: "68ch" },
      transitionTimingFunction: { smooth: "cubic-bezier(0.22, 1, 0.36, 1)" },
      backgroundImage: {
        "grid-fade":
          "linear-gradient(to right, rgb(var(--rv-border-rgb)) 1px, transparent 1px), linear-gradient(to bottom, rgb(var(--rv-border-rgb)) 1px, transparent 1px)",
      },
      backgroundSize: { grid: "72px 72px" },
      keyframes: {
        "fade-up": { from: { opacity: "0", transform: "translateY(12px)" }, to: { opacity: "1", transform: "none" } },
        "pulse-line": { "0%,100%": { opacity: "0.25" }, "50%": { opacity: "1" } },
        marquee: { from: { transform: "translateX(0)" }, to: { transform: "translateX(-50%)" } },
      },
      animation: {
        "fade-up": "fade-up 0.5s cubic-bezier(0.22, 1, 0.36, 1) both",
        "pulse-line": "pulse-line 3s ease-in-out infinite",
        marquee: "marquee 38s linear infinite",
      },
    },
  },
  plugins: [],
};
