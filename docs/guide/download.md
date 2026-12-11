---
title: Download
---

<script setup>
import { useData } from 'vitepress'

const { theme } = useData()
</script>

# Download

> **0.17.0-beta.1 was published before the rename to Exile Emporium.** Its files and the app itself still say Exiled Exchange 2, and it uses the settings folder `exiled-exchange-2`, the same one as Kvan7's Exiled Exchange 2. Its installer has the same identity as Kvan7's app, so installing it may replace an installed copy of that app (not tried). The next pre-release carries the name Exile Emporium.
>
> If you have 0.17.0-beta.1: Exile Emporium is a separate app with its own settings folder, `exile-emporium`. On its first start it copies the settings from the `exiled-exchange-2` folder once and never changes that folder. On macOS and Windows, 0.17.0-beta.1 is not expected to update itself to Exile Emporium, because the app id changes (inferred from how the updaters work, not tested): download the new package and remove the old app. macOS asks for the Accessibility permission again for the new app. On Linux this is not tested.

Download builds of this fork only from its <a :href="theme.github.releasesUrl">Releases page</a>. Do not use third-party mirrors. Current version: <a :href="`${theme.github.releasesUrl}/tag/v${theme.appVersion}`"><span class="bg-gray-100 border rounded px-1">{{ theme.appVersion }}</span></a>

<p v-if="theme.appVersion.includes('-')"><strong>This version is a pre-release (beta).</strong> It has not been run against the game, and its Windows and Linux packages have not been started. Each setup page says what has been tried on that system.</p>

- <a :href="`${theme.github.releasesUrl}/download/v${theme.appVersion}/Exiled-Exchange-2-Setup-${theme.appVersion}.exe`">Windows (installer)</a>
- <a :href="`${theme.github.releasesUrl}/download/v${theme.appVersion}/Exiled-Exchange-2-${theme.appVersion}.exe`">Windows (portable)</a>
- <a :href="`${theme.github.releasesUrl}/download/v${theme.appVersion}/Exiled-Exchange-2-${theme.appVersion}.AppImage`">Linux (AppImage)</a>
- <a :href="`${theme.github.releasesUrl}/download/v${theme.appVersion}/Exiled-Exchange-2-${theme.appVersion}-universal.dmg`">macOS (dmg)</a>

## Packages

A release contains these packages. None of them is signed with a paid developer certificate (the macOS app is signed ad hoc, without an Apple Developer ID), so your system may warn you before it opens the app.

| System              | Package                                  | Automatic updates |
| ------------------- | ---------------------------------------- | ----------------- |
| Windows 10 or later | Installer                                | Yes               |
| Windows 10 or later | Portable `.exe`, no installation         | No                |
| Linux               | AppImage                                 | Yes               |
| macOS 13 or later   | `.dmg`, for Apple Silicon and Intel Macs | Experimental      |

Automatic updates download the new version and install it when you quit the app. No update has been downloaded or installed from a release of this fork yet. The update check of the macOS package reaches the published release (tried on 2026-12-11 on an Apple silicon Mac).

macOS automatic updates are experimental. The macOS app is signed ad hoc, without an Apple Developer ID, and installs updates from the zip file of each release. One update has been tested, on an Apple silicon Mac, with a test build: an arm64 build with its own app identifier, hotkeys, window tracking and the Accessibility check turned off, and its data in a scratch folder. It downloaded the next version from a local server, installed it and restarted. Not tested yet: the universal build from the Releases page, Intel Macs, an update from a GitHub release, an update installed when you quit the app, the first start of a downloaded copy (macOS is expected to ask you to allow it under System Settings > Privacy & Security > Open Anyway), and whether macOS keeps the Accessibility and Screen Recording permissions after an update. If an update fails, download the new dmg from the Releases page.

Without a Developer ID, the macOS update check accepts any ad-hoc signed app with this app's identifier. An update is trusted because it comes from this fork's GitHub release over HTTPS and matches the checksum published with it.

Setup for each system: [Windows](/guide/windows), [macOS](/guide/macos), [Linux](/guide/linux), [GeForce NOW](/guide/geforce-now).

## Requirements

- Path of Exile 2. The app reads Path of Exile 1 items as PoE2 items, so PoE1 prices are wrong.
- Game display mode: Windowed or Windowed Fullscreen. Upstream says the overlay does not work in Fullscreen. This fork has not tested any display mode.
- Game language: English, Russian, Portuguese, French, German, Spanish, Korean, Traditional Chinese, Japanese or Thai. Simplified Chinese and Turkish are not supported. Set **Language** in Settings → General to the game's language.
- GeForce NOW may not copy item text back to your computer. See [GeForce NOW](/guide/geforce-now).

## If you also use Kvan7's Exiled Exchange 2

This section does not describe 0.17.0-beta.1. For that build, see the notice at the top of this page.

Exile Emporium has its own app id, installer and settings folder. On its first start it copies the settings of Kvan7's Exiled Exchange 2 once and leaves that app's settings unchanged. Both apps react to the same hotkeys, so quit one before you use the other. Installing the two side by side has not been tried on Windows or Linux.

## Optional: settings from Awakened PoE Trade

A new install does not need this. To reuse your Awakened PoE Trade settings:

1. Start Exile Emporium once. In its tray menu, choose **Open config folder**. Keep that folder open.
2. In Awakened PoE Trade's tray menu, choose **Open config folder** too.
3. Quit both apps.
4. Copy everything in the Awakened PoE Trade folder into the Exile Emporium folder, replacing the files there.
5. Start Exile Emporium.

This has not been tried in this fork.
