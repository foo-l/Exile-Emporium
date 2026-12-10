import { defineConfig } from "vitepress";

const BASE = "/Exiled-Exchange-2/";

export default defineConfig({
  title: "Exiled Exchange 2",
  description: "App for price-checking items in Path of Exile 2",
  base: BASE,
  // Agent instruction files are for contributors, not site pages.
  srcExclude: ["**/AGENTS.md", "**/CLAUDE.md"],
  mpa: true,
  head: [
    [
      "link",
      { rel: "shortcut icon", type: "image/png", href: `${BASE}favicon.png` },
    ],
  ],
  markdown: {
    theme: "light-plus",
    attrs: {
      leftDelimiter: "{:",
      rightDelimiter: "}",
    },
  },
  themeConfig: {
    // logo: 'TODO', https://github.com/vuejs/vitepress/issues/1401
    appVersion: '0.16.3',
    github: {
      releasesUrl: "https://github.com/foo-l/Exiled-Exchange-2/releases",
    },
    socialLinks: [
      {
        text: "GitHub",
        color: "#181717",
        link: "https://github.com/foo-l/Exiled-Exchange-2",
      },
    ],
    sidebar: [
      {
        items: [
          {
            text: "Download",
            link: "/download",
          },
          {
            text: "Quick Start",
            link: "/quick-start",
          },
          {
            text: "macOS Setup",
            link: "/macos-setup",
          },
        ],
      },
      {
        items: [
          {
            text: "Chat commands",
            link: "/chat-commands",
          },
          {
            text: "OCR Guide",
            link: "/ocr-guide",
          },
          {
            text: "GeForce NOW Feasibility",
            link: "/gfn-feasibility",
          },
        ],
      },
      {
        items: [
          {
            text: "Common issues",
            link: "/issues",
          },
          {
            text: "FAQ",
            link: "/faq",
          },
        ],
      },
    ],
  },
});
