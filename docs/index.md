---
title: Exiled Exchange 2
---

# Exiled Exchange 2

Exiled Exchange 2 is an overlay for Path of Exile 2. Hover an item in the game and press a hotkey. The app copies the item text, shows the item's stats and searches the official trade site for similar items.

![A unique helmet priced in Path of Exile 2](/images/UniqueCheck.png)

Item parsing and pricing work for Path of Exile 2 only. The app also finds a Path of Exile 1 window, but it reads PoE1 items as PoE2 items, so their results are wrong.

## Get started

1. [Download](/guide/download). This fork has no release yet.
2. [Quick Start](/guide/quick-start): the default hotkeys and how a price check works.
3. Setup for your system: [Windows](/guide/windows), [macOS](/guide/macos) or [Linux](/guide/linux). Playing through GeForce NOW: [GeForce NOW](/guide/geforce-now).
4. Something does not work: [Troubleshooting](/troubleshooting/).

## What this fork adds

- **Screen OCR, experimental and off by default.** When copying the item text fails and you have turned OCR on, the next press of the price-check hotkey reads the item from the screen. You check the text before it is priced. See [OCR](/features/ocr).
- **Window detection.** The app looks for a Path of Exile 2, Path of Exile 1 or GeForce NOW window by its title. You can set the title yourself.
- **Manual item text.** You can paste or type item text into the overlay menu and price it.
- **macOS setup.** The app asks for the Accessibility permission it needs at start.
- **GeForce NOW, untested.** The app tries to recognize a GeForce NOW window and then suggests OCR when the copy fails. No one has tried it in a real GeForce NOW session.

## What has been tested

The fork's changes are covered by automated tests. No one has used this fork with the running game yet, on any system. Each setup page says what has been tried on that system.

## Credits

This is a fork of [Exiled Exchange 2](https://github.com/Kvan7/Exiled-Exchange-2) by Kvan7, which is derived from [Awakened PoE Trade](https://github.com/SnosMe/awakened-poe-trade) by SnosMe. The fork's code and issues are at [foo-l/Exiled-Exchange-2](https://github.com/foo-l/Exiled-Exchange-2).

This product isn't affiliated with or endorsed by Grinding Gear Games in any way.
