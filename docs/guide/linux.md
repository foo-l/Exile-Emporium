---
title: Linux Setup
---

# Linux Setup

**What has been tried:** only an automatic start. Each automatic build starts the app on an Ubuntu 22.04 machine with a virtual X11 display, from the unpacked build folder (not from the AppImage) and without the game, and checks that the overlay page loads and that the log has no unexpected error. No one has used this fork on Linux yet. This page describes what the code does.

**Not tried:** starting the AppImage, a price check in the game under Steam/Proton or Wine, the overlay on X11 or Wayland, hotkeys, chat commands, OCR and automatic updates.

## Install

The Linux package is an AppImage (see [Download](/guide/download)). Make the file executable and run it. The AppImage downloads updates by itself and installs them when you quit the app.

## X11 and Wayland

The app treats the session as Wayland when `XDG_SESSION_TYPE` is `wayland` or `WAYLAND_DISPLAY` is set.

- **X11:** the app looks for a window titled exactly "Path of Exile 2" or "Path of Exile". If none is open, it looks again every 5 seconds. If it finds more than one, it uses "Path of Exile 2". While no game window is open, it also takes the only window whose title names GeForce NOW, such as the GeForce NOW app or a browser tab, and then stops looking (see [Known false matches](/guide/geforce-now#known-false-matches)).
- **Wayland:** the app looks at window titles only when Experimental screen OCR fallback is on, and only once at start. Listing windows can open your desktop's screen-sharing dialog. With OCR off, the app uses the title "Path of Exile 2" and does not look again.

On both, you can enter the game window's exact title in **PoE window title** in Settings → General, then restart the app. Hotkeys work only while that window has focus. How the overlay behaves on Wayland is not known.

## Screen OCR

With OCR on, a failed copy is followed by a screen read on the next press (see [OCR](/features/ocr)). The app asks for images of the open windows and uses the one whose title contains the game window's title. If no title matches but only one window is offered, for example after you picked one in the screen-sharing dialog, the app uses that one. Capture depends on your desktop session and may need screen-capture permission.

## Item copy and chat

- If the item copy fails under Proton or Wine, check that **Item copy mode** in Settings → General is "Plain (Ctrl + C)", the default.
- Before each copy, the app puts a placeholder text on the clipboard, so a later read cannot see an old item. If the copy fails, your clipboard holds a text that starts with `__EE2_FORCE_EMPTY_`.
- Chat commands wait 150 ms after opening the chat box before they type, because Proton focuses it late. After a command that starts with `/`, the app does not reopen the chat.

## Game files

The app looks for these files in their default places:

- Game config: `My Games/Path of Exile 2/poe2_production_Config.ini` in your Documents folder, or the Steam/Proton copy at `~/.local/share/Steam/steamapps/compatdata/2694490/pfx/drive_c/users/steamuser/Documents/My Games/Path of Exile 2/poe2_production_Config.ini`. If both exist, the app uses neither. The app reads only your key for advanced item descriptions from it.
- Game log: `~/.wine/drive_c/Program Files (x86)/Grinding Gear Games/Path of Exile 2/logs/Client.txt`, or `~/.local/share/Steam/steamapps/common/Path of Exile 2/logs/Client.txt` for Steam. If both exist, the app uses neither. The app reads the log only after you turn on **Allow reading of Client.txt file**.

If your files are elsewhere, for example in another Steam library or a Flatpak install, or you have both copies of a file, set **PoE config file** and **PoE log file** in Settings → General.

## Settings folder

Open the app's tray menu and choose **Open config folder**. Some desktops show tray icons only with an extension.
