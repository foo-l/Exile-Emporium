import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    // build/*.test.mjs are node:test files; the build runs them with node --test.
    include: ["specs/**/*.test.ts"],
  },
});
