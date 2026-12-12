import { defineConfig } from "vitest/config";
import vue from "@vitejs/plugin-vue";
import tsconfigPaths from "vite-tsconfig-paths";
import { makeIndexFilesPlugin } from "./src/assets/vite-plugin-make-indexes.ts";

export default defineConfig({
  // vue(): Config.ts imports the widget registry, which imports .vue files.
  plugins: [vue(), tsconfigPaths(), makeIndexFilesPlugin()],
  test: {
    globals: true,
    setupFiles: ["./specs/vitest.setup.ts"],
    coverage: {
      provider: "v8",
      include: ["src/**/*.ts", "../ipc/*.ts"],
      exclude: ["src/assets/vite-plugin-make-indexes.ts", "../ipc/types.ts"],
      allowExternal: true,
      reporter: ["text-summary", "html"],
      thresholds: {
        // Raise with `COVERAGE_RATCHET=1 npm run test:coverage` after adding tests.
        "autoUpdate": process.env.COVERAGE_RATCHET
          ? (v: number) => Math.floor(v) - 1
          : false,
        "lines": 72,
        "statements": 72,
        "functions": 73,
        "branches": 67,
        // Rename this key when the folder moves: a glob that matches no files passes silently.
        "src/parser/**": {
          lines: 81,
          statements: 81,
          functions: 92,
          branches: 72,
        },
        // Rename this key when the folder moves: a glob that matches no files passes silently.
        "src/web/price-check/trade/**": {
          lines: 69,
          statements: 69,
          functions: 76,
          branches: 58,
        },
        // Rename this key when the folder moves: a glob that matches no files passes silently.
        "src/web/price-check/filters/**": {
          lines: 70,
          statements: 69,
          functions: 70,
          branches: 71,
        },
      },
    },
  },
});
