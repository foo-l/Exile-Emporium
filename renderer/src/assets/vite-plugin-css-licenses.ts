import type { Plugin } from "vite";
import fs from "fs";
import path from "path";

// Vite's licence file lists JavaScript modules only. These packages reach the
// bundle through CSS: the imports in web/App.vue and Tailwind's generated CSS.
// shortcut: a hand-kept list; main/build/licenses.test.mjs fails when App.vue imports a package missing here
const CSS_PACKAGES = [
  "@fortawesome/fontawesome-free",
  "animate.css",
  "tailwindcss",
];

/** Appends the licences of `CSS_PACKAGES` to Vite's `build.license` file. */
export function cssLicensesPlugin(fileName: string): Plugin {
  return {
    name: "css-licenses",
    apply: "build",
    writeBundle({ dir = "dist" }) {
      const sections = CSS_PACKAGES.map((name) => {
        const pkgDir = path.resolve(
          import.meta.dirname,
          "../../node_modules",
          name,
        );
        const { version, license } = JSON.parse(
          fs.readFileSync(path.join(pkgDir, "package.json"), "utf8"),
        );
        const file = fs.readdirSync(pkgDir).find((f) => /^licen[cs]e/i.test(f));
        if (!file) throw new Error(`No licence file in ${pkgDir}`);
        const text = fs.readFileSync(path.join(pkgDir, file), "utf8").trim();
        return `\n## ${name} - ${version} (${license})\n\n${text}\n`;
      });
      fs.appendFileSync(path.join(dir, fileName), sections.join(""));
    },
  };
}
