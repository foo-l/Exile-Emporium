---
title: Download
---

<script setup>
import { useData } from 'vitepress'

const { theme } = useData()
</script>

# Download

Download builds of this fork only from its <a :href="theme.github.releasesUrl">Releases page</a>. Do not use third-party mirrors. Current version: <a :href="`${theme.github.releasesUrl}/tag/v${theme.appVersion}`"><span class="bg-gray-100 border rounded px-1">{{ theme.appVersion }}</span></a>

<p v-if="theme.appVersion.includes('-')"><strong>This version is a pre-release (beta).</strong> It has not been run against the game. The Windows installer, the portable .exe, the AppImage and the packaged macOS app have not been started; the build starts only the unpacked Windows and Linux apps. Each setup page says what has been tried on that system.</p>

## Packages

A release contains these packages. None of them is signed with a paid developer certificate (the macOS app is signed ad hoc, without an Apple Developer ID), so your system may warn you before it opens the app.

| System              | Package                                                                 | Automatic updates |
| ------------------- | ----------------------------------------------------------------------- | ----------------- |
| Windows 10 or later | <a :href="`${theme.github.releasesUrl}/download/v${theme.appVersion}/Exile-Emporium-Setup-${theme.appVersion}.exe`">Installer</a>                | Yes               |
| Windows 10 or later | <a :href="`${theme.github.releasesUrl}/download/v${theme.appVersion}/Exile-Emporium-${theme.appVersion}.exe`">Portable .exe</a>, no installation | No                |
| Linux               | <a :href="`${theme.github.releasesUrl}/download/v${theme.appVersion}/Exile-Emporium-${theme.appVersion}.AppImage`">AppImage</a>                  | Yes               |
| macOS 13 or later   | <a :href="`${theme.github.releasesUrl}/download/v${theme.appVersion}/Exile-Emporium-${theme.appVersion}-universal.dmg`">.dmg</a>, for Apple Silicon and Intel Macs | Experimental      |

Automatic updates download the new version and install it when you quit the app. No update has been downloaded or installed from a release of this fork yet: no update between two of its releases has been tried, the one from 0.17.0-beta.7 to 0.17.0-beta.8 included. The macOS files of 0.17.0-beta.2, 0.17.0-beta.3 and 0.17.0-beta.7 were built on a maintainer's Mac, not by GitHub's build, because GitHub had no macOS runner for this repository when they were built. All files of 0.17.0-beta.4, 0.17.0-beta.5, 0.17.0-beta.6 and 0.17.0-beta.8 come from GitHub's build.

macOS automatic updates are experimental. The macOS app is signed ad hoc, without an Apple Developer ID, and installs updates from the zip file of each release. One update has been tested, on an Apple silicon Mac, with a test build: an arm64 build with its own app identifier, hotkeys, window tracking and the Accessibility check turned off, and its data in a scratch folder. It downloaded the next version from a local server, installed it and restarted. Not tested yet: the universal build from the Releases page, Intel Macs, an update from a GitHub release, an update installed when you quit the app, the first start of a downloaded copy (macOS is expected to ask you to allow it under System Settings > Privacy & Security > Open Anyway), and whether macOS keeps the Accessibility and Screen Recording permissions after an update. If an update fails, download the new dmg from the Releases page.

Without a Developer ID, the macOS update check accepts any ad-hoc signed app with this app's identifier. An update is trusted because it comes from this fork's GitHub release over HTTPS and matches the checksum published with it.

macOS matches the Accessibility permission by that same identifier. Another ad-hoc signed program that uses it could therefore use the permission you gave this app. This follows from Apple's technical note on code requirements and has not been tried on purpose. Take the app only from the Releases page.

Setup for each system: [Windows](/guide/windows), [macOS](/guide/macos), [Linux](/guide/linux), [GeForce NOW](/guide/geforce-now).

## Requirements

- Path of Exile 2. The app reads Path of Exile 1 items as PoE2 items, so PoE1 prices are wrong. When it attaches to a Path of Exile 1 window it shows a notice that says so, once per start. For Path of Exile 1, use [Awakened PoE Trade](https://github.com/SnosMe/awakened-poe-trade); both apps have the same default hotkeys, so change them in one if you run both.
- Game display mode: Windowed or Windowed Fullscreen. Upstream says the overlay does not work in Fullscreen. This fork has not tested any display mode.
- Game language: English, Russian, Portuguese, French, German, Spanish, Korean, Traditional Chinese, Japanese or Thai. Simplified Chinese and Turkish are not supported. Set **Language** in Settings → General to the game's language.
- GeForce NOW may not copy item text to your computer. See [GeForce NOW](/guide/geforce-now).

## If you also use Kvan7's Exiled Exchange 2

Exile Emporium has its own app id, installer and settings folder. On its first start it copies the settings of Kvan7's Exiled Exchange 2 once and leaves that app's settings unchanged. Both apps react to the same hotkeys, so quit one before you use the other. Installing the two side by side has not been tried.

## Optional: settings from Awakened PoE Trade

A new install does not need this. To reuse your Awakened PoE Trade settings:

1. Start Exile Emporium once. In its tray menu, choose **Open config folder**. Keep that folder open.
2. In Awakened PoE Trade's tray menu, choose **Open config folder** too.
3. Quit both apps.
4. Copy everything in the Awakened PoE Trade folder into the Exile Emporium folder, replacing the files there.
5. Start Exile Emporium.

This has not been tried in this fork.
