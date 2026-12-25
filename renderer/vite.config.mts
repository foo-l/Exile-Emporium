import path from "path";
import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";
import { makeIndexFilesPlugin } from "./src/assets/vite-plugin-make-indexes";
import { cssLicensesPlugin } from "./src/assets/vite-plugin-css-licenses";

// the licence texts of the bundled packages; electron-builder ships it in resources/licenses
const LICENSE_FILE = "licenses.md";

// https://vitejs.dev/config/
export default defineConfig({
  build: {
    target: "esnext",
    assetsInlineLimit: 0,
    sourcemap: true,
    license: { fileName: LICENSE_FILE },
  },
  optimizeDeps: {
    esbuildOptions: { target: "esnext" },
  },
  plugins: [
    vue({
      template: {
        compilerOptions: {
          isCustomElement: (tag) => tag === "webview",
        },
      },
    }),
    makeIndexFilesPlugin(),
    cssLicensesPlugin(LICENSE_FILE),
  ],
  resolve: {
    alias: [
      { find: "@", replacement: path.resolve(__dirname, "./src") },
      { find: "@ipc", replacement: path.resolve(__dirname, "./src/../../ipc") },
      { find: "@specs", replacement: path.resolve(__dirname, "./specs") },
      // vuedraggable's UMD build does require("vue"), which would bundle a second Vue with the template compiler
      { find: /^vue$/, replacement: "vue/dist/vue.runtime.esm-bundler.js" },
    ],
    extensions: [".ts", ".js", ".vue", ".json"],
  },
  define: {
    "import.meta.vitest": "undefined",
    // i18n.ts uses the Composition API only (legacy: false)
    "__VUE_I18N_LEGACY_API__": "false",
  },
  server: {
    proxy: {
      "^/(config|uploads|proxy|read-picture)": {
        target: "http://127.0.0.1:8584",
      },
      "/events": { ws: true, target: "http://127.0.0.1:8584" },
    },
  },
});
