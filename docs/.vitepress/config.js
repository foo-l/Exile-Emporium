import { defineConfig } from "vitepress";

const BASE = "/Exile-Emporium/";
const SITE_URL = `https://foo-l.github.io${BASE}`;
const SITE_TITLE = "Exile Emporium";

export default defineConfig({
  title: SITE_TITLE,
  description:
    "An overlay for Path of Exile 2 with price check, map check and stash search. Not affiliated with Grinding Gear Games.",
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
  // Link-preview and canonical tags, per page. Works with mpa: true (runs at build time).
  transformHead({ pageData, siteConfig }) {
    // 404.html is served for every missing URL: it has no address of its own.
    if (pageData.isNotFound) return [];
    const path = pageData.relativePath.replace(/(?:(^|\/)index)?\.md$/, "$1");
    const url = `${SITE_URL}${path}`;
    const title = pageData.title && pageData.title !== SITE_TITLE
      ? `${pageData.title} | ${SITE_TITLE}`
      : SITE_TITLE;
    const description = pageData.frontmatter.description || siteConfig.site.description;
    return [
      ["link", { rel: "canonical", href: url }],
      ["meta", { property: "og:type", content: "website" }],
      ["meta", { property: "og:site_name", content: SITE_TITLE }],
      ["meta", { property: "og:title", content: title }],
      ["meta", { property: "og:description", content: description }],
      ["meta", { property: "og:url", content: url }],
      ["meta", { name: "twitter:card", content: "summary" }],
    ];
  },
  markdown: {
    theme: "light-plus",
    attrs: {
      leftDelimiter: "{:",
      rightDelimiter: "}",
    },
  },
  themeConfig: {
    // logo: 'TODO', https://github.com/vuejs/vitepress/issues/1401
    appVersion: '0.17.0-beta.6',
    github: {
      releasesUrl: "https://github.com/foo-l/Exile-Emporium/releases",
    },
    socialLinks: [
      {
        text: "GitHub",
        color: "#181717",
        link: "https://github.com/foo-l/Exile-Emporium",
      },
    ],
    sidebar: [
      {
        text: "Get started",
        items: [
          { text: "Download", link: "/guide/download" },
          { text: "Quick Start", link: "/guide/quick-start" },
          { text: "Windows Setup", link: "/guide/windows" },
          { text: "macOS Setup", link: "/guide/macos" },
          { text: "Linux Setup", link: "/guide/linux" },
          { text: "GeForce NOW", link: "/guide/geforce-now" },
          { text: "PlayStation 5 and Xbox", link: "/guide/consoles" },
          { text: "Item text as a QR code", link: "/tools/qr-bridge" },
        ],
      },
      {
        text: "Features",
        items: [
          { text: "Price Check", link: "/features/price-check" },
          { text: "Item Info", link: "/features/item-info" },
          { text: "Map Check", link: "/features/map-check" },
          { text: "Stash Search", link: "/features/stash-search" },
          { text: "Chat commands", link: "/features/chat-commands" },
          { text: "OCR Guide", link: "/features/ocr" },
          { text: "Widgets", link: "/features/widgets" },
          { text: "XP Tracker", link: "/features/xp-tracker" },
          { text: "Item Data", link: "/features/item-data" },
          { text: "Client Log Parser", link: "/features/client-log" },
        ],
      },
      {
        text: "Troubleshooting",
        items: [
          { text: "Common issues", link: "/troubleshooting/" },
          { text: "Nothing happens", link: "/troubleshooting/nothing-happens" },
          { text: "No stats to select", link: "/troubleshooting/no-stats" },
          { text: "Failed to load leagues", link: "/troubleshooting/leagues" },
          { text: "Private Leagues", link: "/troubleshooting/private-leagues" },
          { text: "Too Complex Query", link: "/troubleshooting/complex-query" },
          { text: "Settings reset on start", link: "/troubleshooting/invalid-config" },
          { text: "FAQ", link: "/troubleshooting/faq" },
        ],
      },
      {
        text: "Reference",
        items: [
          { text: "Settings", link: "/reference/settings" },
          { text: "What the app reads", link: "/reference/what-the-app-reads" },
          { text: "Command-line options", link: "/reference/command-line" },
        ],
      },
    ],
  },
});
