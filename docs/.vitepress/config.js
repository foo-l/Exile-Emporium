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
    appVersion: '0.17.0-beta.1',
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
        text: "Get started",
        items: [
          { text: "Download", link: "/guide/download" },
          { text: "Quick Start", link: "/guide/quick-start" },
          { text: "Windows Setup", link: "/guide/windows" },
          { text: "macOS Setup", link: "/guide/macos" },
          { text: "Linux Setup", link: "/guide/linux" },
          { text: "GeForce NOW", link: "/guide/geforce-now" },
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
