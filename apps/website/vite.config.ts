import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath, URL } from "node:url";

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@ratvic/design-tokens/tokens.css": fileURLToPath(new URL("../../packages/design-tokens/src/tokens.css", import.meta.url)),
      "@": fileURLToPath(new URL("./src", import.meta.url)),
      "@ratvic/ui": fileURLToPath(new URL("../../packages/ui/src/index.ts", import.meta.url)),
      "@ratvic/design-tokens": fileURLToPath(new URL("../../packages/design-tokens/src/index.ts", import.meta.url)),
      "@ratvic/validation": fileURLToPath(new URL("../../packages/validation/src/index.ts", import.meta.url)),
    },
  },
  build: {
    target: "es2020",
    cssCodeSplit: true,
    rollupOptions: {
      output: {
        manualChunks: {
          react: ["react", "react-dom", "react-router-dom"],
          motion: ["framer-motion"],
        },
      },
    },
  },
});
