---
title: GeForce NOW
---

# GeForce NOW

**What has been tried:** on the maintainer's Mac, without the game, a test window titled "Path of Exile 2 on GeForce NOW" was opened after the app. The app recognized it as Path of Exile 2 through GeForce NOW and attached its overlay 3.9 seconds after the window opened. On 2026-12-11 that title was read from a real session: the GeForce NOW app for macOS names its window "Path of Exile 2 on GeForce NOW" while it streams the game.

In that session, on one Mac (macOS 27.2.1) with test builds newer than 0.17.0-beta.3: the overlay attached to the GeForce NOW window, the price-check hotkey reached the app, the item copy failed with an empty clipboard, and the next press read the item text from the GeForce NOW window. The screen read missed the name of one of the two items it was tried on; see the limits in [OCR](/features/ocr).

**Not tried:** GeForce NOW on Windows or Linux, where the window title is not known, and other screen sizes or game languages. For those, this page describes what the code does.

## Why the normal price check may fail

With GeForce NOW, the game runs on a remote computer. When the app presses the copy keys, the game copies the item there. GeForce NOW may not pass that text back to your computer's clipboard, so the app finds no item text.

## What you can do when the copy fails

- **Screen OCR.** Turn on **Experimental screen OCR fallback** in Settings → General. After a failed copy, press the same price-check hotkey again within 15 seconds. That press reads the item from the GeForce NOW window on your screen and price checks it. Compare the result with the item in the game; **Review text** shows what was read. See [OCR](/features/ocr).
- **A QR code of the item text.** The page [Item text as a QR code](/tools/qr-bridge) gives the app the exact text, without text recognition. See the steps below.
- **Manual text.** Press `Shift + Space` to open the overlay. Paste or type the item text into the box in the overlay menu, then press `Ctrl + Enter` (or Command + Enter on macOS) or click **Price check**.

When the copy fails and OCR is off, the price-check window shows a hint. If the app thinks you play through GeForce NOW, the hint names GeForce NOW.

### Item text through a QR code

The app looks for this code in each price-check screen read, so **Experimental screen OCR fallback** must be on.

1. Open [Item text as a QR code](/tools/qr-bridge) in a browser inside the stream, for example the browser of the Steam overlay. A browser on your own computer does not get the text you copy in the game.
2. In the game, point at the item and press `Ctrl + C`.
3. Paste the text into the box on the page. The code appears under it. Keep the whole code visible.
4. Press the price-check hotkey. As with every screen read, the first press tries the copy.
5. When the app asks for it, press the hotkey again within 15 seconds. That press reads the screen, finds the code and price checks its text.

With **The game window is a console stream** on, the first press already reads the screen.

**Not tried:** this has not been used in a GeForce NOW session. The stream is compressed video, and a blurred or compressed code may not be found. The app then reads the screen with text recognition as before.

## What does not work through GeForce NOW

The [XP tracker](/features/xp-tracker) and the [client log](/features/client-log) read the game's log file, `Client.txt`. Through GeForce NOW the game writes that file on the remote computer, so the client log gets no data. The XP tracker works when you type the area level in its **Area** field. With **Allow reading of Client.txt file** on, the app's log says so.

## How the app finds a GeForce NOW window

The app looks only at window titles. On macOS it reads them only when Screen Recording is already allowed, so finding the window never makes macOS ask for it. A title counts as GeForce NOW when it contains "GeForce NOW" or "NVIDIA Games Streaming".

- One GeForce NOW window with the game's name in its title, for example "Path of Exile 2": the app uses it.
- More than one game window: the app uses the title "Path of Exile 2" and writes a warning to its log. Set the title yourself.
- No game window, also when the GeForce NOW app is open without a game: the app looks again every 5 seconds, except on Linux under Wayland and on macOS without Screen Recording.

On macOS without Screen Recording the app cannot read titles. It then asks macOS one thing: whether a program named "GeForceNOW" is running. If it is, the app uses the title "Path of Exile 2 on GeForce NOW". If GeForce NOW starts later and the overlay has not appeared over a game window yet, the app restarts itself once to use that title. In 0.17.0-beta.3 and earlier the app waited for a window titled exactly "Path of Exile 2" and never appeared over GeForce NOW on such a Mac.

If GeForce NOW names its window only "GeForce NOW" while you play, which was not checked on Windows and Linux, the app keeps waiting. Then set the title yourself.

To choose the window yourself, enter its exact title in **PoE window title** in Settings → General, then restart the app.

The app cannot see window titles:

- on macOS without Screen Recording permission;
- on Linux under Wayland while OCR is off. With OCR on, it lists the windows once at start, and that can open the desktop's screen-sharing dialog.

On Linux it then cannot tell that you play through GeForce NOW, unless the title you set contains one of the words above. On macOS it can, from the running GeForce NOW program, unless you set a title without those words.

## Known false matches

Any window whose title contains one of those words counts, for example the GeForce NOW app's own window or a web page about GeForce NOW. If such a window is open while you play on your own computer, the hint after a failed copy may name GeForce NOW. A window with both the game's name and one of those words in its title, such as a web page about playing Path of Exile 2 on GeForce NOW, is taken for the game. Keep it closed until the app has found the game, or set the window title yourself.

## For maintainers

What still needs to be measured in a live session is listed in [GeForce NOW feasibility](https://github.com/foo-l/Exile-Emporium/blob/master/maintainers/gfn-feasibility.md).
