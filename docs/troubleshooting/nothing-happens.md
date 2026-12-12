---
title: Nothing happens when I try to price check
---

# Nothing happens when I try to price check

## What one press does

1. The app's hotkeys work only while the game window has focus. When another window is in front, the app does not receive them.
2. The app empties the clipboard. On Linux it writes a placeholder text instead, so the length in the log line below is not 0 there.
3. It presses the copy keys in the game:
   - **Item copy mode** "Plain" (the default): `Ctrl + C`.
   - "Advanced descriptions": `Ctrl` + the game's show-mods key + `C`. The app reads the show-mods key from the game's config file and uses `Alt` when it cannot, so this is `Ctrl + Alt + C` for most players.
4. It waits for **Clipboard read delay** (150 ms by default), then reads the clipboard once.
5. If the clipboard does not hold item text, the log gets a line such as:

   ```
   warn [ClipboardPoller] No item text found 150 ms after the copy keys (clipboard length: 0).
   ```

   The price-check window then shows "No item text was copied". The Item info hotkey and the item action keys show nothing; only the log line appears.

## Find the cause

Open the overlay (`Shift + Space` by default), click the cog button, and open **Debug**. Press the hotkey over an item, then read the new lines.

**No new line at all.** The app did not receive the hotkey.

- Click into the game so that it has focus, then try again.
- Look for a line about the hotkey being reserved, used twice, or taken by another program. See [Messages only in the log](/troubleshooting/#messages-only-in-the-log).
- On a Mac, window managers such as Rectangle and Spectacle can take the same key combination. Players of Awakened PoE Trade report that quitting Rectangle helped; not tried with this app. Quit the other program, or change the key in one of the two.
- On a Mac, while another program has Secure Input on, macOS blocks hotkeys that are a single key, Option + a key or Shift + Option + a key. This is reported by developers of other Mac apps and has not been tried with this app. The default `F5` and `F9` are single keys; if they do nothing, add Control to them.
- Check which window the app chose. With **PoE window title** empty, a `[GameWindow]` line at start names the game it found, or says that it found none, found several, or could not look; it does not show the window title. With a title set, there is no such line. If the app chose the wrong window, or none, set **PoE window title** in **General** to the game window's title and restart the app. If the overlay does not open at all on a Mac, see [If the overlay never appears](/guide/macos#if-the-overlay-never-appears).

**`No item text found` with `clipboard length: 0`** (on Linux: the length of the placeholder). The game copied nothing. Test the game alone:

1. Hover an item in the game.
2. Press the copy keys yourself: `Ctrl + C`, or in the "Advanced descriptions" mode `Ctrl` + your show-mods key + `C` (`Ctrl + Alt + C` for most players).
3. Paste into a text editor.

If nothing pastes, another program uses that key combination, or the game does not get it. Players of the upstream projects reported these programs:

- ASUS GPU Tweak II
- Radeon Software
- Display Pilot (BenQ)
- AutoHotkey scripts
- Discord (its clip key)

Close them one at a time, or change their keys, until the game copies the item. Under CrossOver or Wine, check that **Item copy mode** is "Plain", the default.

**The game copies the item, but the log still says `No item text found`.** The game copied it after the app looked. The app reads the clipboard once per press, a short time after it sends the copy keys. Raise **Clipboard read delay** in **General**, for example from 150 to 300 ms. The allowed range is 50 to 1000 ms.

**`No item text found` with another clipboard length.** The clipboard held text that is not an item, or an item in a game language the app does not support. The supported languages are those under **Language** in **General**.

## If the copy cannot work

The [experimental OCR fallback](/features/ocr) reads the item from the screen on the next press. It is off by default and has to be turned on in **General**. You can also paste or type the item text into the **Paste the item text here** box (it names Ctrl + V, or Cmd + V on macOS) in the overlay's widget menu and press **Price check**.
