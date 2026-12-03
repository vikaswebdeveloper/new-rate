import { defineConfig } from "vitest/config";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  test: { include: ["tests/**/*.test.ts"], testTimeout: 90_000, hookTimeout: 90_000 },
  resolve: {
    alias: {
      "@": path.resolve(root, "src"),
      // "server-only" throws when imported outside a Next.js server build; tests run on the server side anyway
      "server-only": path.resolve(root, "tests/stubs/server-only.ts"),
    },
  },
});
