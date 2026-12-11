---
title: GeForce NOW
---

# GeForce NOW

**What has been tried:** on the maintainer's Mac, without the game, a test window titled "Path of Exile 2 on GeForce NOW" was opened after the app. The app recognized it as Path of Exile 2 through GeForce NOW and attached its overlay 3.9 seconds after the window opened. That title was a guess.

**Not tried:** a real GeForce NOW session on any system. The real title of a GeForce NOW game window is not known. Hotkeys, the item copy, the overlay and OCR through GeForce NOW have not been tried. This page describes what the code does.

## Why the normal price check may fail

With GeForce NOW, the game runs on a remote computer. When the app presses the copy keys, the game copies the item there. GeForce NOW may not pass that text back to your computer's clipboard, so the app finds no item text.

## What you can do when the copy fails

- **Screen OCR.** Turn on **Experimental screen OCR fallback** in Settings → General. After a failed copy, press the same price-check hotkey again within 15 seconds. That press reads the item from the GeForce NOW window on your screen. Check the recognized text before you continue. See [OCR](/features/ocr).
- **Manual text.** Press `Shift + Space` to open the overlay. Paste or type the item text into the box in the overlay menu, then press `Ctrl + Enter` (or Command + Enter on macOS) or click **Price check (Ctrl + V)**.

When the copy fails and OCR is off, the price-check window shows a hint. If the app thinks you play through GeForce NOW, the hint names GeForce NOW.

## How the app finds a GeForce NOW window

The app looks only at window titles. On macOS it reads them only when Screen Recording is already allowed, so finding the window never makes macOS ask for it. A title counts as GeForce NOW when it contains "GeForce NOW", "NVIDIA Games Streaming" or the word "GFN".

- One GeForce NOW window with the game's name in its title, for example "Path of Exile 2": the app uses it.
- No game window, but one GeForce NOW window: the app uses it.
- More than one candidate: the app uses the title "Path of Exile 2" and writes a warning to its log. Set the title yourself.
- No candidate: the app looks again every 5 seconds, except on Linux under Wayland and on macOS without Screen Recording.

To choose the window yourself, enter its exact title in **PoE window title** in Settings → General, then restart the app.

The app cannot see window titles:

- on macOS without Screen Recording permission;
- on Linux under Wayland while OCR is off. With OCR on, it lists the windows once at start, and that can open the desktop's screen-sharing dialog.

It then cannot tell that you play through GeForce NOW, unless the title you set contains one of the words above.

## Known false matches

Any window whose title contains one of those words counts, for example the GeForce NOW app's own window or a web page about GeForce NOW. If such a window is open while you play on your own computer, the hint after a failed copy may name GeForce NOW. And while no game window is open, the app can pick such a window instead of waiting for the game. Keep it closed until the app has found the game, or set the window title yourself.

## For maintainers

What still needs to be measured in a live session is listed in [GeForce NOW feasibility](https://github.com/foo-l/Exiled-Exchange-2/blob/master/maintainers/gfn-feasibility.md).
