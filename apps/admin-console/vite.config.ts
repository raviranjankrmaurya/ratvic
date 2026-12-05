import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath, URL } from "node:url";

const alias = (path: string) => fileURLToPath(new URL(path, import.meta.url));

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@ratvic/design-tokens/tokens.css": alias("../../packages/design-tokens/src/tokens.css"),
      "@": alias("./src"),
      "@ratvic/auth": fileURLToPath(new URL("../../packages/auth/src/index.ts", import.meta.url)),
      "@ratvic/ui": alias("../../packages/ui/src/index.ts"),
      "@ratvic/design-tokens": alias("../../packages/design-tokens/src/index.ts"),
      "@ratvic/api-client": alias("../../packages/api-client/src/index.ts"),
      "@ratvic/types": alias("../../packages/types/src/index.ts"),
      "@ratvic/validation": alias("../../packages/validation/src/index.ts"),
    },
  },
  build: { target: "es2020" },
});
