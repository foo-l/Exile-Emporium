---
title: Windows Setup
---

# Windows Setup

**What has been tried:** only an automatic start. Each automatic build starts the app on a Windows Server 2025 machine, from the unpacked build folder and without the game, and checks that the overlay page loads and that the log has no unexpected error. No one has installed or used this fork on Windows yet. This page describes what the code does.

**Not tried:** the installer and the portable `.exe`, a price check in the game, the overlay, hotkeys, OCR, automatic updates and the administrator dialog.

## Install

There are two packages (see [Download](/guide/download)):

- **Installer.** It lets you choose the install folder. It downloads updates by itself and installs them when you quit the app.
- **Portable `.exe`.** It runs without installing. It checks for updates but does not download them.

The packages are not signed. Windows may warn that the file comes from an unknown publisher before it runs.

## Administrator rights

The app does not need administrator rights. But if Path of Exile 2 runs as administrator, the app cannot reach the game window. It then shows "PoE2 window - No access". Quit the app and start it as administrator too.

## Game window

The app looks for a window titled exactly "Path of Exile 2" or "Path of Exile". If none is open, it looks again every 5 seconds. If it finds more than one, it uses "Path of Exile 2". While no game window is open, it also takes the only window whose title names GeForce NOW, such as the GeForce NOW app or a browser tab, and then stops looking (see [Known false matches](/guide/geforce-now#known-false-matches)).

To choose the window yourself, enter its exact title in **PoE window title** in Settings → General, then restart the app. Hotkeys work only while that window has focus.

Upstream says the overlay does not work when the game runs in Fullscreen; use Windowed or Windowed Fullscreen. This fork has not tested any display mode.

## Game files

The app looks for these files in their default places:

- Game config: `Documents\My Games\Path of Exile 2\poe2_production_Config.ini`. The app reads only your key for advanced item descriptions from it.
- Game log: `C:\Program Files (x86)\Grinding Gear Games\Path of Exile 2\logs\Client.txt`, or `C:\Program Files (x86)\Steam\steamapps\common\Path of Exile 2\logs\Client.txt` for Steam. If both logs exist, the app uses neither. The app reads the log only after you turn on **Allow reading of Client.txt file**.

If the game is installed elsewhere, or you have both logs, set **PoE config file** and **PoE log file** in Settings → General.

## Settings folder

Right-click the app's icon in the notification area and choose **Open config folder**.
