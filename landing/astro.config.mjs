import { defineConfig } from "astro/config";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  build: { format: "file", inlineStylesheets: "always" },
  redirects: { "/logso": "/logos" },
  image: {
    service: {
      entrypoint: "./src/lib/images.ts",
      config: { avif: { quality: 47, effort: 3 }, webp: { quality: 75 } },
    },
  },
  markdown: { shikiConfig: { theme: "github-dark-default" } },
  server: { port: 3000 },
  devToolbar: { enabled: false },
  vite: { plugins: [tailwindcss()], build: { assetsInlineLimit: 8192 } },
});
