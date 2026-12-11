---
title: Download
# Set to true when the first fork release is published (maintainers/release.md, step 12).
released: false
---

<script setup>
import { useData } from 'vitepress'

const { theme, frontmatter } = useData()
</script>

# Download

<div v-if="!frontmatter.released">

**This fork has no release yet.** Its <a :href="theme.github.releasesUrl">Releases page</a> is empty. Until the first release, the only way to run the app is to build it from source: see [CONTRIBUTING.md](https://github.com/foo-l/Exiled-Exchange-2/blob/master/.github/CONTRIBUTING.md). Do not use third-party mirrors.

</div>
<div v-else>

Download builds of this fork only from its <a :href="theme.github.releasesUrl">Releases page</a>. Do not use third-party mirrors. Latest version: <span class="bg-gray-100 border rounded px-1">{{ theme.appVersion }}</span>

- <a :href="`${theme.github.releasesUrl}/download/v${theme.appVersion}/Exiled-Exchange-2-Setup-${theme.appVersion}.exe`">Windows (installer)</a>
- <a :href="`${theme.github.releasesUrl}/download/v${theme.appVersion}/Exiled-Exchange-2-${theme.appVersion}.exe`">Windows (portable)</a>
- <a :href="`${theme.github.releasesUrl}/download/v${theme.appVersion}/Exiled-Exchange-2-${theme.appVersion}.AppImage`">Linux (AppImage)</a>
- <a :href="`${theme.github.releasesUrl}/download/v${theme.appVersion}/Exiled-Exchange-2-${theme.appVersion}-universal.dmg`">macOS (dmg)</a>

</div>

## Packages

A release contains these packages. None of them is signed with a paid developer certificate (the macOS app is signed ad hoc, without an Apple Developer ID), so your system may warn you before it opens the app.

| System              | Package                                  | Automatic updates |
| ------------------- | ---------------------------------------- | ----------------- |
| Windows 10 or later | Installer                                | Yes               |
| Windows 10 or later | Portable `.exe`, no installation         | No                |
| Linux               | AppImage                                 | Yes               |
| macOS 13 or later   | `.dmg`, for Apple Silicon and Intel Macs | Experimental      |

Automatic updates download the new version and install it when you quit the app. They have not been tried from a release of this fork, because it has none.

macOS automatic updates are experimental. The macOS app is signed ad hoc, without an Apple Developer ID, and installs updates from the zip file of each release. One update has been tested, on an Apple silicon Mac, with a test build: an arm64 build with its own app identifier, hotkeys, window tracking and the Accessibility check turned off, and its data in a scratch folder. It downloaded the next version from a local server, installed it and restarted. Not tested yet: the universal build from the Releases page, Intel Macs, an update from a GitHub release, an update installed when you quit the app, the first start of a downloaded copy (macOS is expected to ask you to allow it under System Settings > Privacy & Security > Open Anyway), and whether macOS keeps the Accessibility and Screen Recording permissions after an update. If an update fails, download the new dmg from the Releases page.

Without a Developer ID, the macOS update check accepts any ad-hoc signed app with this app's identifier. An update is trusted because it comes from this fork's GitHub release over HTTPS and matches the checksum published with it.

Setup for each system: [Windows](/guide/windows), [macOS](/guide/macos), [Linux](/guide/linux), [GeForce NOW](/guide/geforce-now).

## Requirements

- Path of Exile 2. The app reads Path of Exile 1 items as PoE2 items, so PoE1 prices are wrong.
- Game display mode: Windowed or Windowed Fullscreen. Upstream says the overlay does not work in Fullscreen. This fork has not tested any display mode.
- Game language: English, Russian, Portuguese, French, German, Spanish, Korean, Traditional Chinese, Japanese or Thai. Simplified Chinese and Turkish are not supported. Set **Language** in Settings → General to the game's language.
- GeForce NOW may not copy item text back to your computer. See [GeForce NOW](/guide/geforce-now).

## If you also use Kvan7's Exiled Exchange 2

This fork has the same package name, settings folder and installer identity as Kvan7's Exiled Exchange 2. It uses and changes that app's settings, and installing it may replace an installed copy of that app. This has not been tried.

## Optional: settings from Awakened PoE Trade

A new install does not need this. To reuse your Awakened PoE Trade settings:

1. Start Exiled Exchange 2 once. In its tray menu, choose **Open config folder**. Keep that folder open.
2. In Awakened PoE Trade's tray menu, choose **Open config folder** too.
3. Quit both apps.
4. Copy everything in the Awakened PoE Trade folder into the Exiled Exchange 2 folder, replacing the files there.
5. Start Exiled Exchange 2.

This has not been tried in this fork.
