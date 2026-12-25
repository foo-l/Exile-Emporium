---
title: PlayStation 5 and Xbox
---

# PlayStation 5 and Xbox

**Not tested with a console.** Nobody has tried this with a PlayStation 5, an Xbox or one of the programs below. This page says what the app does and what the programs' own source code and documentation say. Tell us what you see in [an issue](https://github.com/foo-l/Exile-Emporium/issues).

Exile Emporium runs on a computer, not on a console. It can help a console player only when the console's picture is in a window on that computer: through remote play, through Xbox Cloud Gaming, or from a capture card. The game on a console cannot copy an item's text, so the app reads the item from the picture with [OCR](/features/ocr).

Trade is shared: Path of Exile 2 has one trade realm for PC, PlayStation and Xbox, so the prices the app shows are the ones a console player gets.

## Set it up

In **Settings → General**:

1. Tick **The game window is a console stream (PS5, Xbox)**.
2. Enter the title of the window that shows the game in **PoE window title**, exactly as the window has it.
3. Turn on **Experimental screen OCR fallback**. On macOS, allow Screen Recording when asked.
4. Restart Exile Emporium.

| Program | Window title | Where the title comes from |
| --- | --- | --- |
| PS Remote Play (Windows, macOS) | `PS Remote Play` | other programs that look for it; not from Sony |
| chiaki-ng (Windows, macOS, Linux) | `chiaki-ng`, or `chiaki-ng:` and the profile name | its source code, version 1.10.1 |
| Greenlight 2.4.2 (Xbox) | `Greenlight - Streaming ` and the console's id | its source code; "Streaming" follows Greenlight's language |
| OBS projector (capture card) | `Projector - Source: ` and the source's name | its source code, version 33; follows OBS's language |
| Xbox app, Xbox Cloud Gaming in a browser | not known | read it from the window or the task bar while you play |

None of these titles names the game, so the app cannot tell that Path of Exile 2 is in the picture. This is why it does not look for these windows by itself.

## Price check an item

Show the item's panel in the game, then press the price-check hotkey (`Ctrl + D` unless you changed it) on the computer's keyboard while the stream window has the focus. That one press reads the window once and price checks what it read. Compare the result with the item; **Review text** shows what was read.

A [controller button](/features/price-check#controller-button) connected to the computer can stand for that hotkey (experimental, not tried with a controller). The stream program receives the same press and passes it on to the console, so choose two buttons the game does not use together.

The hotkey itself must be a key your stream program does not use. chiaki-ng and Greenlight turn many keyboard keys into controller buttons; `D` is free in chiaki-ng's defaults.

## What the setting changes

- Every press of the price-check hotkey reads the screen. Without the setting, the app first tries to copy and reads the screen only on the next press.
- The app sends no keys to the window. Stream programs turn keys into controller buttons: in chiaki-ng `C` is Triangle and `Enter` is Cross, so the copy keys and a chat command would press buttons in the game.
- So these do nothing: chat commands, the stash search, the stash tab scroll, and the item hotkeys other than the price check (item check, wiki and the others, which need the copied text).
- With OCR off, a press reads nothing and the price-check window says to turn OCR on.

## What does not work

- The [XP tracker](/features/xp-tracker) works only when you type the area level in its **Area** field, and the [client log](/features/client-log) gets no data: a console keeps no `Client.txt` on your computer.
- The screen read was measured only on pictures from the PC game. A console draws the item panel for a controller, and a stream blurs small text; how well it is read there is not known.
- A controller button cannot be the hotkey.
- A PlayStation Portal and PlayStation cloud streaming put no picture on a computer.
