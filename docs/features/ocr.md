---
title: OCR Guide
---

Exiled Exchange 2 includes OCR for Heist gem recognition and an experimental item-text fallback. Both are off until you enable **Experimental screen OCR fallback** in General settings. OCR runtime files and language models are bundled during the normal build; users do not need to install OCR software or download language data.

## Heist gem OCR

Each press of the Heist hotkey asks the operating system for images of the open windows and recognizes text only in the image of the game window. The hotkey works only while **Experimental screen OCR fallback** is enabled in General settings; with it off, EE2 does not register the hotkey and never reads the screen.

1. Open the widget by clicking near the Settings button.
   ![](https://i.imgur.com/Y0RJune.png)

   The widget can be placed at the bottom of the screen.
   ![](https://i.imgur.com/bkNDKYg.png)

2. Edit the widget and assign a hotkey.
   ![](https://i.imgur.com/GeOMcal.png)

Before pressing the hotkey, keep both icons fully visible and ensure the text is not covered by the health bar or other elements.

![](https://i.imgur.com/Mu6B6it.png)
![](https://i.imgur.com/cM2i3Rk.png)

## Experimental item-text fallback

Enable **Experimental screen OCR fallback** in General settings to opt in. It is off by default. The price-check hotkey always tries the normal clipboard path first. If that fails and OCR is enabled, the price-check window asks you to press the same hotkey again within 15 seconds. That press sends no copy keys and does not read the clipboard; it reads the screen instead. EE2 asks the operating system for images of the open windows, uses only the image of the configured game window, recognizes all text in it, and looks for an item whose name or base type is in its item data. The other images are not used, and no image is stored or sent anywhere. While recognition runs, further presses of the hotkey are ignored. If nothing is recognized, the next press within 15 seconds tries the screen again; after a successful read, the hotkey goes back to the clipboard. One press never reads both the clipboard and the screen, because Grinding Gear Games' developer policy allows one screen or clipboard read per key press. There is no separate capture action.

Before parsing, the price-check window shows the lines it attributes to the item and the rarity it inferred, and lets you correct both. If no known item is found, or the corrected text cannot be parsed, it keeps the text and says so: put the item name on the first line and, for rare and unique items, the base type on the second line.

Limits of the text conversion:

- Gems are not located automatically.
- The screen does not show which modifiers are implicit, enchanted, or from runes. Lines are searched as explicit modifiers first and as implicit modifiers second.
- A normal item is reported as rare when other text sits directly above its name; change the rarity before continuing. Currency and other items without a rarity use the `—` entry.
- Up to two lines below the last recognized line are kept, because a misread last modifier cannot be told apart from the text under the tooltip. Delete them if they do not belong to the item.
- Magic items are found by spaces between words, so not in Japanese or Chinese.
- Elemental damage per element is not read from the weapon properties, because the screen distinguishes elements by colour only.
- Lines that match no known modifier are listed as unknown modifiers and are not searched.

OCR language is resolved from the app language unless you choose a separate OCR language in General settings; it does not inspect the image to guess a language. The bundled models cover English, Russian, Traditional Chinese, Korean, Japanese, German, Spanish, Portuguese, French, and Thai. At runtime, Tesseract initializes only the selected language model plus English; when English is selected, it initializes English alone. It releases the previous language set before switching. Model data comes from a pinned [`tessdata_fast` revision](https://github.com/tesseract-ocr/tessdata_fast/tree/87416418657359cb625c412a48b6e1d6d41c29bd) and is checksum-verified during build; model names and checksums are recorded in `main/ocr-languages.json`.

Screen capture can require OS permission. EE2 only enumerates host window titles where available and under the relevant permission rules; detecting GeForce NOW does not request screen access. If clipboard item text is unavailable, the normal flow explains how to opt into OCR. OCR does not read remote-game clipboard contents. GeForce NOW capture quality, fullscreen behavior, OCR accuracy, and latency have not been validated in a live streaming session, so GFN support remains experimental and unverified.

OCR may misread item names, values, or modifiers. Always review the captured text before using the price-check result.
