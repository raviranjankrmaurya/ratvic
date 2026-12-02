/** Typed mirror of tokens.css for use in TS (charts, canvas, mail templates). */
export const colors = {
  bg: "#0B0F14",
  surface: "#141A20",
  surfaceElevated: "#1B232B",
  primary: "#007A74",
  accent: "#3DDC97",
  text: "#E8EDF2",
  textSecondary: "#94A3B8",
  border: "#26313B",
  success: "#22C55E",
  warning: "#F59E0B",
  error: "#EF4444",
} as const;

export const fonts = {
  sans: '"Inter Variable", Inter, system-ui, sans-serif',
  mono: '"JetBrains Mono Variable", ui-monospace, monospace',
} as const;

export const layout = { container: 1280, headerHeight: 72 } as const;
export const motion = { ease: [0.22, 1, 0.36, 1] as const, fast: 0.16, base: 0.32, slow: 0.64 };
export type ColorToken = keyof typeof colors;
