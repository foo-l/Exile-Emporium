---
title: Exile Emporium
---

# Exile Emporium

Exile Emporium is an overlay for Path of Exile 2. Hover an item in the game and press a hotkey. The app copies the item text, shows the item's stats and searches the official trade site for similar items.

[Download](/guide/download) the installer, portable .exe, AppImage or macOS app. Every release so far is a pre-release (beta).

![The price check window of the unique helmet Atziri's Disdain, listing trade results, next to the game inventory](/images/UniqueCheck.png)

Item parsing and pricing work for Path of Exile 2 only. The app also finds a Path of Exile 1 window, but it reads PoE1 items as PoE2 items, so their results are wrong. It says so once when it attaches to such a window, and names [Awakened PoE Trade](https://github.com/SnosMe/awakened-poe-trade), the tool for Path of Exile 1.

## Get started

1. [Download](/guide/download).
2. [Quick Start](/guide/quick-start): the default hotkeys and how a price check works.
3. Setup for your system: [Windows](/guide/windows), [macOS](/guide/macos) or [Linux](/guide/linux). Playing through GeForce NOW: [GeForce NOW](/guide/geforce-now). Playing on a console with its picture on the computer: [PlayStation 5 and Xbox](/guide/consoles).
4. Something does not work: [Troubleshooting](/troubleshooting/).

## What this fork adds or changes

- **Screen OCR, experimental and off by default.** When copying the item text fails and you have turned OCR on, the next press of the price-check hotkey reads the item from the screen. You check the text before it is priced. See [OCR](/features/ocr).
- **Window detection.** The app looks for a Path of Exile 2, Path of Exile 1 or GeForce NOW window by its title. You can still set the title yourself, as in Kvan7's version.
- **Manual item text, changed.** Kvan7's Exiled Exchange 2 already has a text box in the overlay menu for item text; it starts a price check on every change to the text. In this fork the text box waits until you press `Ctrl + Enter` or click the button, so you can paste or type the whole item first.
- **macOS Accessibility prompt, changed.** Kvan7's Exiled Exchange 2 already asks for the Accessibility permission at start, and quits if it is not granted within 15 seconds. In this fork a dialog explains the step and offers to open System Settings. It comes back after each minute of waiting and offers to restart the app, and after a restart that did not help it gives advice for an entry that does not match, until you grant the permission or choose Quit.
- **GeForce NOW, untested.** The app tries to recognize a GeForce NOW window and then suggests OCR when the copy fails. No one has tried it in a real GeForce NOW session.

## What has been tested

The fork's changes have automated tests that use stand-ins for the game. No one has used this fork with the running game yet, on any system. Each setup page says what has been tried on that system.

## Credits

Exile Emporium is a fork of [Exiled Exchange 2](https://github.com/Kvan7/Exiled-Exchange-2) by Kvan7, which is derived from [Awakened PoE Trade](https://github.com/SnosMe/awakened-poe-trade) by SnosMe. The fork's code and issues are at [foo-l/Exile-Emporium](https://github.com/foo-l/Exile-Emporium).

Timeless Jewel calculations by [FrZRyZe](https://github.com/FrZRyZe/poe2-timeless-jewels).

This product isn't affiliated with or endorsed by Grinding Gear Games in any way.
