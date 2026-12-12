import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    // esbuild and tsc read this alias from tsconfig.json; vitest does not.
    alias: { "@ipc": fileURLToPath(new URL("../ipc", import.meta.url)) },
  },
  test: {
    // build/*.test.mjs are node:test files; the build runs them with node --test.
    include: ["specs/**/*.test.ts"],
    coverage: {
      provider: "v8",
      include: ["src/**/*.ts"],
      reporter: ["text-summary", "html"],
      thresholds: {
        // Raise with `COVERAGE_RATCHET=1 npm run test:coverage` after adding tests.
        "autoUpdate": process.env.COVERAGE_RATCHET
          ? (v: number) => Math.floor(v) - 1
          : false,
        "lines": 65,
        "statements": 65,
        "functions": 69,
        "branches": 60,
        // Rename this key when the file moves: a glob that matches no files passes silently.
        "src/host-files/requestGuards.ts": {
          lines: 99,
          statements: 96,
          functions: 99,
          branches: 94,
        },
      },
    },
  },
});
