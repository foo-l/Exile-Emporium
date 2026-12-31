---
title: OCR Guide
---

# OCR

OCR reads text from an image of the game window. It is experimental. The OCR runtime and its language models come with the app; you do not install anything.

Two features use OCR: the item-text fallback of the price check, and the Heist gem lookup of the Item search widget. Both work only with **Experimental screen OCR fallback** turned on in General settings.

## Item-text fallback

It is off by default. To use it, turn on **Experimental screen OCR fallback** in General settings.

It works only with the two price-check hotkeys. The other hotkeys, such as Item info or the wiki and stash search keys, never read the screen.

1. A price-check hotkey always copies the item text first.
2. When the copy fails and OCR is on, the price-check window asks you to press a price-check hotkey again within 15 seconds.
3. That next press reads the screen instead. It sends no copy keys and does not read the clipboard.

One press never reads both the clipboard and the screen, because Grinding Gear Games' developer policy allows one screen or clipboard read per key press.

- While recognition runs, more presses of the price-check hotkeys are ignored.
- If nothing is recognized, the next press within 15 seconds tries the screen again.
- After a successful read, the hotkeys go back to copying.
- When OCR is off and the copy fails, the price-check window explains how to turn OCR on.

To read the screen, the app asks the operating system for images of the open windows. It uses only the image of the game window: the window whose title contains the configured or detected game window title. On Linux, when the system returns exactly one window, that window is used. The app recognizes the text in that image. The game centres every line of an item tooltip on one vertical line. When at least three lines above each other are centred like that, the app keeps only the text of that area and drops the rest: chat, the area name, other panels. When no such lines are found, it keeps all text.

Before that, the app looks in the image for a QR code made by the page [Item text as a QR code](/tools/qr-bridge). When it finds one, it uses the text in the code as a copied item: nothing is recognized, no review opens, and **Keep a record of screen reads** saves nothing for that read. The page is meant for GeForce NOW; it has not been tried there, and a blurred or video-compressed code may not be found. See [GeForce NOW](/guide/geforce-now).

The app first looks for the tooltip without reading anything: light strokes in lines, centred above each other on a nearly black box. Lists and chat, whose lines start or end at one side, count less. This takes a few hundredths of a second. Then it reads only the area around those lines, enlarged to the height the text recognition reads best. A line that was seen and not read, such as a base type between the ornaments of the title, is read once more on its own. When too little text is found there, it reads the whole image to find the tooltip by its words, which takes two to three times as long. The log has a line with the times of each read: `info [Shortcuts] Screen read: capture 80 ms, recognition 450 ms, 9 lines` (the numbers are an example). It then looks for an item whose name or base type is in its item data. The other images are not used, and no image is sent anywhere. An image is stored only when **Keep a record of screen reads** is on (see below).

The app searches for the item with the lines it attributes to it right away, for every rarity (a copied rare item waits for the Search button), unless automatic search is turned off in Settings > Price check. The overlay takes the focus for the result, so the window stays open when you move the pointer and you can change the filters; press `Esc` or click the game to go back to the game. Lines below the last modifier the app recognises, such as the grey help text of a tooltip, are not listed as filters; a misread modifier in that place is left out with them and shows under **Review text**. While the overlay has the focus for a read item, it draws no background shade. Above the result, the price-check window says that the item was read from the screen, and a **Review text** button shows those lines and the rarity the app inferred. You can correct both and search again.

When no modifier was read, or some lines were not recognised, the same row says so in orange: the search below it is then one for the item without them. It runs all the same; open **Review text** to add what is missing.

If no known item is found, or the text cannot be parsed, the window shows the text for review at once and says so. The overlay has the focus here too.

### The review text

The text is laid out as a template, with a heading in square brackets above each part:

```
[Name]
Hypnotic Circle
[Base type]
Sapphire Ring
[Modifiers]
+17 to maximum Life
[Not recognized]
1O% incresed Mna
```

Items without a name of their own have only `[Base type]`. Lines under `[Not recognized]` match no text of the game and are not searched: correct them, or delete them. The headings are for you; the app ignores them, and you may delete them.

**Fix text** corrects what the app can: the same corrections as after a screen read (see below), each line put under its heading. Use it after typing, or after pasting a text from another tool. **Continue to price check** makes them too, so the button only shows you the result first.

A mark stands beside each line, except headings and blank lines:

- A grey check mark: the line was read exactly as the game data has it, apart from capitals, accents, spaces and punctuation. A number can still be misread as another number, such as 17 as 11. The app has no table of the values a modifier can roll, so it cannot see that.
- An orange question mark: the app corrected the line, or it matches no text of the game data. Compare it with the item. The name of a rare item and the item class under the base type always have this mark, because they are not in the game data; neither changes the search.

Below the name and the base type, the question mark is a button. A click lists up to five known modifiers closest to that line, with the numbers of the line. A click on one puts it in the place of the line; choose the modifier the line already shows to confirm it. Nothing is searched and the screen is not read again until you press **Continue to price check**. A line you replace under `[Not recognized]` is searched too; **Fix text** moves it to the modifiers.

Up to 0.17.0-beta.3 every screen read stopped at the review first, and that window closed as soon as the pointer moved, unless you held the hold key of the price check (Ctrl by default). In 0.17.0-beta.4 the window of a read item still closed that way, and a rare item waited for a Search button that could not be reached.

The game draws tooltips in small capitals, so the text comes back in capitals, often with marks of the background beside a line. The app compares names, properties and modifiers without regard to case, leaves such marks out, and shows the lines as the game would copy them.

Misread characters are corrected from the game data:

- Names, property names and modifiers are compared by their letters and digits alone, so lost accents, marks and spaces do not matter. This includes the spaces that the text recognition puts between the characters of Japanese, Chinese, Korean and Thai.
- A text that still differs is replaced by the one text of the data nearest to it, within one wrong character for a text of 7 characters, and up to four for one of 40. For Japanese, Chinese and Korean, whose characters each hold more, one is allowed from 4 characters and four from 30. When two texts are as near, the line stays as it was read.
- A digit inside a word is read as the letter it looks like (`T0` as `TO`), and a letter inside a number as the digit (`1S%` as `15%`).
- A percent sign read as something else (`24°o`, `+3196`) is a percent sign again when the modifier has one there.

Other numbers are never changed, so compare them with the item. Check the lines under **Review text** when a result looks wrong.

Limits of the text conversion:

- Gems are not located automatically.
- The tooltip is found by its centred lines, not by the pointer. Other text of the window that has more centred lines above each other than the tooltip is taken for it.
- The screen does not show which modifiers are implicit, enchanted, or from augments. Lines are searched as explicit modifiers first and as implicit modifiers second.
- A normal item is reported as rare when other text sits directly above its name; change the rarity under **Review text**. Currency and other items without a rarity use the `—` entry.
- Up to two lines below the last recognized line are kept, because a misread last modifier cannot be told apart from the text under the tooltip. Delete them if they do not belong to the item.
- A magic item in Japanese, Chinese, Korean or Thai is found by its base type, and shown without the rest of its name.
- Elemental damage per element is not read from the weapon properties, because the screen distinguishes elements by colour only.
- Lines that match no known modifier are listed as unknown modifiers and are not searched.

OCR may misread item names, values, or modifiers. Compare the item in the price-check window with the item in the game, and use **Review text** when they differ.

## A picture you give the app

With **Experimental screen OCR fallback** on, the paste box of the overlay menu also takes a picture of an item: paste a screenshot with `Ctrl + V` (`Cmd + V` on macOS), or drop a picture file on the box. The app reads the item from that picture like a screen read and price checks it, with the same **Review text**. No screen is read and no screen permission is needed.

- PNG or JPEG, at most 20 MB, 8192 pixels on a side and 40 million pixels in all. With several pictures, only the first is read; a paste while the last picture is still being read is ignored.
- The picture stays in the app's memory: it is not saved, not sent anywhere, and not kept by **Keep a record of screen reads**.
- With the setting off, the box says that a picture needs it. Nothing is read.

This was tried only with the unit tests' made-up pictures, which are not decoded or read, and not on a real system.

## Record of screen reads

**Keep a record of screen reads** appears under the OCR option and is off by default. It is for testing the screen read, so that a bad read can be looked at afterwards. With it on, each read of the item hotkey saves, in the folder `ocr-log` inside the config folder (tray icon menu, **Open config folder**):

- the image of the game window, as `ocr-<time>-<number>.png`;
- a line in `ocr-log.ndjson` with the time, the path of that image and the lines the app recognized;
- a second line in the same file with the item the text was matched to, the filters the price check made and the trade search it built. It is written when the price-check window shows the item, so it is missing when no item was found.
- a line for each correction you make afterwards: the text of **Review text** as you left it, when you changed it, and the item, filters and trade search of a later search of the same read, when they differ from the ones before. A number you change, a tick you remove and a stat you add or change are in it. Nothing is written for a review you leave as it was.

The newest 100 images are kept and older ones are deleted. `ocr-log.ndjson` is not trimmed. An image can show private information such as chat, so turn the option off and delete the folder when you no longer need it. The setting stays on this computer: a **Settings as text** export does not carry it, and importing someone else's text does not switch it on.

## Heist gem lookup

The Item search widget (the magnifier button in the overlay menu) has a hotkey named **Perform an OCR for a Skill Gem**. To set it, hover the widget, click Edit, and choose a key. It is unbound by default.

The key works only with **Experimental screen OCR fallback** turned on. While the setting is off, the app does not register the key, and the widget's settings page says so.

With the setting on, each press of that key reads the screen. The press captures the game window in the same way, looks for two lock icons on one line, one on each side of a Heist gem name, recognizes the text between them, and adds the gems it finds to the widget. It does not read the clipboard.

Heist is Path of Exile 1 content, and this app parses and prices Path of Exile 2 items. The gem names are recognized in Russian when the app language is Russian, and in English otherwise.

## Languages

The OCR language follows the app language unless you choose a separate **OCR language** in General settings. The app does not inspect the image to guess a language. The bundled models cover English, Russian, Traditional Chinese, Korean, Japanese, German, Spanish, Portuguese, French, and Thai.

Each language loads its own model plus English; English loads alone. The app releases the previous language set before switching. When **Experimental screen OCR fallback** is on, the app loads the Heist gem language (English, or Russian with Russian as the app language) as soon as settings are applied, and switches when a screen read needs another language.

Model data comes from a pinned [`tessdata_fast` revision](https://github.com/tesseract-ocr/tessdata_fast/tree/87416418657359cb625c412a48b6e1d6d41c29bd) and is checksum-verified during the build; model names and checksums are recorded in `main/ocr-languages.json`.

## Permissions and what has been tried

Screen capture can require permission from the operating system.

To find the game window and to detect GeForce NOW, the app lists the titles of the open windows, without their contents. Unless a window title is set in General settings, it does this at start and when settings change, and on Windows, macOS and Linux X11 also every 5 seconds while no game window is found. After a failed copy with OCR off, it lists them again to choose the right hint, except on Linux.

- macOS: only when Screen Recording permission was already granted, so detection never asks for it.
- Windows, and Linux in an X11 session: whether or not OCR is on.
- Linux in a Wayland session: only when OCR is on, and never every 5 seconds. The code expects each listing there to open the desktop's screen-sharing dialog. This has not been tried.

The item-text fallback has been tried against the game in one GeForce NOW session on macOS (1920x1080, English), with test builds newer than 0.17.0-beta.3. There the screen read missed the names of two items and returned everything in capitals, and no item was found. The enlarging and the matching described above were made for that; with them, the app's reader and item finder get the name, the armour value and the four modifiers of a rare body armour out of the image saved in that session. On the four images of that session, the app's reader now returns the lines of the tooltip and one stray line, and no chat or area name. Neither has been tried in the game yet. For the other languages, accuracy has been measured mostly on rendered images and on a few screenshots, not in the game. The Heist gem lookup has not been tried against the game.
