---
title: Download
---

<script setup>
import { useData } from 'vitepress'

const { theme } = useData()
</script>

Download builds maintained by this fork from the Releases page. Do not use third-party mirrors.

**No fork release has been published yet.** The links below resolve once the first fork release exists; until then, build from source.

| Download link                                                                                                                                      | Automatic updates | Startup time |
| -------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------- | ------------ |
| <a :href="`${theme.github.releasesUrl}/download/v${theme.appVersion}/Exiled-Exchange-2-Setup-${theme.appVersion}.exe`">Windows 10+ (installer)</a> | ✔                | Fast         |
| <a :href="`${theme.github.releasesUrl}/download/v${theme.appVersion}/Exiled-Exchange-2-${theme.appVersion}.exe`">Windows 10+ (portable)</a>        | ❌                | Slower       |
| <a :href="`${theme.github.releasesUrl}/download/v${theme.appVersion}/Exiled-Exchange-2-${theme.appVersion}.AppImage`">Linux (AppImage)</a>         | ✔                | n/a          |
| <a :href="`${theme.github.releasesUrl}/download/v${theme.appVersion}/Exiled-Exchange-2-${theme.appVersion}-universal.dmg`">macOS (dmg)</a>         | ✔ (experimental) | n/a          |

Latest version is <span class="bg-gray-100 border rounded px-1">{{ theme.appVersion }}</span>

\*Current builds are not signed with a paid developer certificate. The operating system may ask you to confirm before opening the app. For macOS permissions, see the [macOS setup guide](/macos-setup).{:.text-sm}

macOS automatic updates are experimental. The macOS app is signed ad hoc, without an Apple Developer ID, and installs updates from the zip file of each release. One update has been tested, on an Apple silicon Mac: an arm64 build downloaded the next version from a local server, installed it and restarted. Not tested yet: the universal build from the Releases page, Intel Macs, an update from a GitHub release, the first start of a downloaded copy (macOS asks you to allow it under System Settings > Privacy & Security > Open Anyway), and whether macOS keeps the Accessibility and Screen Recording permissions after an update. If an update fails, download the new dmg from the Releases page.

---

### Requirements

- PoE display mode
  - ✔ Windowed Fullscreen, Windowed
  - ❌ Fullscreen
- PoE language
  - ✔ English, Russian, Portuguese, French, German, Spanish, Korean, Traditional Chinese, Japanese, Thai
  - ❌ Simplified Chinese, Turkish

Translation status for each language:

[![Translation status](https://translate.codeberg.org/widget/exiled-exchange-2/exiled-exchange-2/multi-auto.svg)](https://translate.codeberg.org/engage/exiled-exchange-2/)

No Administrator rights required, but\
⚠ **If you run PoE client as Admin, OS security boundaries take effect.
In order for Exiled Exchange 2 to have access to the PoE window, it must be started with Administrator rights.**

**GeForce NOW:** Copying item text from the remote game's clipboard is unavailable. The shared [screen OCR](/ocr-guide) and manual item text paths are experimental alternatives; see [GeForce NOW feasibility](/gfn-feasibility) for current status and live-validation limits.

---

### Optional settings migration from Awakened PoE Trade

New installs do not need these steps. To reuse settings from Awakened PoE Trade:

1. Quit both apps.
2. Copy `apt-data` from `%APPDATA%\awakened-poe-trade` to `%APPDATA%\exiled-exchange-2`.

- Resulting directory structure should look like this:
- `%APPDATA%\exiled-exchange-2\apt-data\`
  - `config.json`

3. Start Exiled Exchange 2. Review General settings if the copied window title still points to Path of Exile 1.
