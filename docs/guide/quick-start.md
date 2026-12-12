---
title: Quick Start
---

# Quick Start

## How a price check works

1. Hover an item in Path of Exile 2 and press the price-check hotkey, `Ctrl + D` by default.
2. The app presses the game's copy keys for you: `Ctrl + C` by default, as Kvan7's current development code does. In the "Advanced descriptions" item copy mode it presses `Ctrl + Alt + C`; if you changed the game's key for advanced item descriptions and the app found and read the game's config file, it uses that key in place of `Alt`. No one has checked either mode with this fork in the current game.
3. The app waits a moment (**Clipboard read delay** in Settings → General, 150 ms by default), reads the clipboard once and shows the item in the price-check window.

A price check replaces whatever was on your clipboard. Hotkeys work only while the game window has focus. Run the game in Windowed or Windowed Fullscreen: upstream says the overlay does not work in Fullscreen, and this fork has not tested any display mode. On macOS, `Ctrl` is the Control key, not Command.

### When the copy fails

The price-check window says that no item text was copied. You can then turn on **Experimental screen OCR fallback** in Settings → General. It is off by default.

With OCR on, a failed copy works like this: press the same price-check hotkey again within 15 seconds. That press reads the item from the screen instead of the clipboard. Check the recognized text, correct it if needed, and continue. Only the two price-check hotkeys do this. See [OCR](/features/ocr) and [Nothing happens when I price check](/troubleshooting/nothing-happens).

## Default hotkeys

- `Ctrl + D`: price check. Moving the mouse away closes the window. To keep it open, hold `Ctrl` and move the cursor into the window; then you can release `Ctrl`.
- `Ctrl + Alt + D`: price check in a window that stays open when you move the mouse.
- `Shift + Space`: open or close the overlay with its widgets.
- `F5`: go to your hideout (`/hideout`).
- `F9`: go to character selection (`/exit`).
- `Ctrl` + mouse wheel: switch stash tabs.

Other actions have no hotkey by default, so they do not clash with other programs. To set or change hotkeys, press `Shift + Space`, click the cog button in the overlay menu and open **Hotkeys**. Every setting is listed in [Settings](/reference/settings).

## The price-check window

When you price check an item, a window like this appears:

![The price check window of a pair of rare boots, with stat filters and a list of trade results, next to the game inventory](/images/RareCheck.png)

The app does not decide which stats matter. You tick the stats and filters to search for. Which stats are worth searching for comes from knowing the game's builds.

Some of the item's stats are grouped into "pseudo" stats. For example, the resistances from several modifiers are added up into one "total Elemental Resistance" stat. These sums start unticked.

The numbers next to each stat are the minimum and maximum to search for on the trade site. The app fills in the minimum a little below the item's roll, so that the search finds similar items. You can change them.
