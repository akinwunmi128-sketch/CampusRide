import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["tests/**/*.test.mjs", "tests/**/*.spec.ts", "tests/**/*.spec.mjs"],
    exclude: ["tests/*.test.ts", "node_modules/**", ".next/**"],
  },
});
