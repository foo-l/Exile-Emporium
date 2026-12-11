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
        "lines": 50,
        "statements": 50,
        "functions": 49,
        "branches": 46,
        // Rename this key when the folder moves: a glob that matches no files passes silently.
        "src/parser/**": {
          lines: 74,
          statements: 74,
          functions: 87,
          branches: 66,
        },
        // Rename this key when the folder moves: a glob that matches no files passes silently.
        "src/web/price-check/trade/**": {
          lines: 31,
          statements: 30,
          functions: 25,
          branches: 29,
        },
        // Rename this key when the folder moves: a glob that matches no files passes silently.
        "src/web/price-check/filters/**": {
          lines: 51,
          statements: 50,
          functions: 56,
          branches: 50,
        },
      },
    },
  },
});
