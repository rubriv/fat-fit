import { defineConfig } from "vitest/config";
import path from "node:path";

// Runs against a real (local) Supabase stack: `npx supabase start` + .env.local.
export default defineConfig({
  test: { include: ["tests/integration/**/*.test.ts"], environment: "node", testTimeout: 30_000, hookTimeout: 60_000 },
  resolve: { alias: { "@": path.resolve(__dirname, ".") } },
});
