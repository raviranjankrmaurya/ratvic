import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import { fileURLToPath, URL } from "node:url";

const alias = (path: string) => fileURLToPath(new URL(path, import.meta.url));

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@": alias("./apps/website/src"),
      "@ratvic/ui": alias("./packages/ui/src/index.ts"),
      "@ratvic/design-tokens": alias("./packages/design-tokens/src/index.ts"),
      "@ratvic/validation": alias("./packages/validation/src/index.ts"),
      "@ratvic/types": alias("./packages/types/src/index.ts"),
    },
  },
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["./vitest.setup.ts"],
    include: ["packages/**/*.test.{ts,tsx}", "apps/**/*.test.{ts,tsx}", "tests/**/*.test.ts"],
    css: false,
  },
});
