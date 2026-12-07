---
title: OCR Guide
---

This guide covers the existing Heist gem OCR and experimental item text capture.

OCR runtime files and English and Russian language data are included in app builds. The app prepares these files during the build; users do not need to download or install OCR files.

### Heist gem OCR

1. Open the widget by clicking near the Settings button.
   ![](https://i.imgur.com/Y0RJune.png)

   I prefer to place it at the bottom.
   ![](https://i.imgur.com/bkNDKYg.png)

2. Edit the widget and assign a hotkey.
   ![](https://i.imgur.com/GeOMcal.png)

### Rules to follow before pressing the hotkey

1. Both icons should be fully visible.
   ![](https://i.imgur.com/Mu6B6it.png)

2. The text should not be occluded by health bar or other elements.
   ![](https://i.imgur.com/cM2i3Rk.png)

Happy hunting!

### Experimental item text fallback

Enable **Experimental screen OCR fallback** in General settings to opt in. It is off by default. When item copying fails, the normal price-check hotkey captures the configured game window and recognizes the visible tooltip. No separate capture action is needed. The price-check window asks you to review the recognized text and provide its item class and rarity before parsing.

OCR runtime and the currently supported baseline language data are bundled with the app. macOS may require Screen Recording permission; Linux capture depends on the desktop capture backend. Fullscreen behavior and GeForce NOW capture quality still need live validation. OCR does not read the remote game's clipboard.
