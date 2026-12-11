---
title: macOS Setup
---

# macOS Setup

**What has been tried:** the app was started on the maintainer's Apple Silicon Mac, from a development build and from a package built on that Mac, without the game. It found and attached to a test window titled "Path of Exile 2". One automatic update was installed with a test build; see [Download](/guide/download).

**Not tried:** a price check in the running game, natively or through CrossOver or Whisky; hotkey presses in the game; OCR on a real game screen; an Intel Mac; a downloaded release and how Gatekeeper treats it.

## Install

You need macOS 13 or later. The `.dmg` runs natively on Apple Silicon and Intel Macs. Open it and drag Exiled Exchange 2 into Applications.

The app is signed ad hoc, without an Apple Developer ID, so macOS will probably refuse to open it the first time. It is expected to let you choose **Open Anyway** in **System Settings → Privacy & Security**. This has not been tried with a downloaded copy of this fork.

## Accessibility (required)

The app needs Accessibility permission to receive its hotkeys and to press the game's copy keys. The app does not start until it has it.

1. At start, the app shows "Exiled Exchange 2 needs Accessibility permission to run." Choose **Open Accessibility Settings**.
2. In **System Settings → Privacy & Security → Accessibility**, turn on Exiled Exchange 2. If it is not in the list, unlock the settings and add it with the **+** button.
3. Go back to the app. It checks for the permission for one minute. If it is still missing, the dialog comes back.

Choosing **Quit** in that dialog closes the app.

## Screen Recording (optional)

The app never asks for Screen Recording just to find the game window. Without it:

- The app cannot read window titles, so it does not detect the game. It uses the title "Path of Exile 2", or the title you set in **PoE window title** in Settings → General.
- Screen OCR cannot capture the game.

Screen Recording is needed for automatic window detection and for [OCR](/features/ocr). macOS may ask for it the first time the app captures the screen: on the OCR press after a failed copy, or when you press the **Perform an OCR for a Skill Gem** hotkey of the Item search widget. That hotkey is left over from Path of Exile 1, where it read Heist gems. It has no key by default, and it works only while **Experimental screen OCR fallback** is on. After you allow Screen Recording, restart the app so that it detects the game window.

## Keys

- Hotkeys use the Control key, not Command. `Ctrl + D` means Control + D.
- The app copies items with Control + C (`Ctrl + C`) by default.
- Chat commands and stash search paste with Command + V.

## Game through CrossOver or Wine

If the item copy fails, check that **Item copy mode** in Settings → General is "Plain (Ctrl + C)", the default. As the setting's hint says, turn on Advanced Mod Descriptions in the game if the copy lacks the full modifier text.

## Game files

The app looks for the game's config at `~/Library/Application Support/Path of Exile 2/Preferences/poe2_production_Config.ini` and for its log at `~/Library/Caches/com.GGG.PathOfExile/Logs/Client.txt`. These paths have not been checked against the game. If your files are elsewhere, for example inside a CrossOver bottle, set **PoE config file** and **PoE log file** in Settings → General. The app reads the log only after you turn on **Allow reading of Client.txt file**.

## Updates and settings

- Automatic updates on macOS are experimental; [Download](/guide/download) says what has been tested. If Settings → About shows "Error while checking for updates", see [Troubleshooting](/troubleshooting/#error-while-checking-for-updates).
- To open the folder with your settings, click the app's icon in the menu bar and choose **Open config folder**.
