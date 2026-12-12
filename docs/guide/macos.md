---
title: macOS Setup
---

# macOS Setup

**What has been tried:** the app was started on the maintainer's Apple Silicon Mac, from a development build and from a package built on that Mac, without the game. It found and attached to a test window titled "Path of Exile 2". One automatic update was installed with a test build; see [Download](/guide/download).

**Not tried:** a price check in the running game, natively or through CrossOver or Whisky; hotkey presses in the game; OCR on a real game screen; an Intel Mac; a downloaded release and how Gatekeeper treats it; turning on the Accessibility permission for a packaged build.

## Install

You need macOS 13 or later. The `.dmg` runs natively on Apple Silicon and Intel Macs. Open it and drag Exile Emporium into Applications.

The app is signed ad hoc, without an Apple Developer ID, so macOS will probably refuse to open it the first time. It is expected to let you choose **Open Anyway** in **System Settings → Privacy & Security**. This has not been tried with a downloaded copy of this fork.

## Accessibility (required)

The app needs Accessibility permission to receive its hotkeys and to press the game's copy keys. The app does not start until it has it.

Start the app from Finder, the Dock or Launchpad after you drag it into Applications.

The list is named differently by macOS version:

- Up to macOS 26: **Accessibility**, in **System Settings → Privacy & Security**. Not looked at on such a Mac for this fork.
- macOS 27.0 to 27.2: **Device Control and Data Access**. This name was read on a Mac with macOS 27.2.
- macOS 27.3: Apple announced a list named **System & App Protection Override**, where the app is added from a list. This was read in Apple's announcement of 2026-11-16 and has not been seen on a Mac.

Steps:

1. At start, the app shows a dialog titled "Accessibility permission required" with the message "Exile Emporium needs Accessibility permission to run." Choose **Open Accessibility Settings**.
2. In **System Settings → Privacy & Security → Accessibility**, turn on Exile Emporium. If it is not in the list, unlock the settings and add it with the **+** button.
3. The app continues once macOS reports the permission. If that does not happen within a minute, the dialog comes back and offers to restart the app.

If the permission is still missing after one minute, the dialog comes back with the message "Exile Emporium still has no Accessibility permission." It then has three buttons: **Restart**, **Open Accessibility Settings** and **Quit**. **Quit** closes the app.

### If the switch is on and the app still asks

If the switch is already on, press **Restart** in the dialog: the app starts again by itself. macOS sometimes reports the permission to an app only after a restart; this is reported for other apps and has not been seen with this one.

If the app then asks again, the dialog says that it was restarted. Press **Open Accessibility Settings**. If the switch is off, turn it on. If it is on, macOS holds an entry that does not match this copy of the app: in the list, select Exile Emporium, remove it with the **−** button, then add it again with the **+** button. The app continues once macOS reports the permission.

If the dialog says "Exile Emporium does not run from the Applications folder", quit the app, move it into Applications and start it from there. For a copy that runs from the disk image or the Downloads folder, macOS can keep a permission entry that does not match it.

Once the app runs, its log (Debug page) has a line with how the check ended, for example `info [Accessibility] Permission: trusted after 1 round of the dialog`.

### If you come from Exiled Exchange 2 or Awakened PoE Trade

Guides for those apps tell you to add the program inside the app, or to start the app from Terminal. That should not be needed here, because Exile Emporium is signed as one app. This was read from the signature of the package. Turning the switch on with a published build has not been tried yet.

## Screen Recording (optional)

The app never asks for Screen Recording just to find the game window. Without it:

- The app cannot read window titles, so it does not detect the game. It uses the title "Path of Exile 2", or the title you set in **PoE window title** in Settings → General.
- While the GeForce NOW app is running, it uses the title "Path of Exile 2 on GeForce NOW" instead. See [GeForce NOW](/guide/geforce-now).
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
