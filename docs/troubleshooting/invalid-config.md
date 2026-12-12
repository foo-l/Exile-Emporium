---
title: Settings reset every time the app starts
---

# Settings reset every time the app starts

Your settings are back to the defaults each time the app starts, and the app shows no message about it.

## Why it happens

The app keeps its settings in `config.json`, in its config folder. When it starts and cannot use that file, it starts with the default settings. This happens when the file is not valid JSON, for example after a hand edit with a typo, or when it is JSON but not a settings file this version can read.

The app does not change or delete the broken file. From then on it saves your settings to `config.json.tmp` next to it. The app never reads `config.json.tmp`, so at the next start it finds the broken `config.json` again and starts with the defaults again.

## Fix

1. Open the app's tray menu and choose **Open config folder**. The folder with `config.json` opens.
2. Quit the app with **Quit** in the same menu.
3. Rename `config.json` to `config.json.broken`.
4. If there is a `config.json.tmp`, it holds the settings you saved during the last session, starting from the defaults. Rename it to `config.json` to keep them, or delete it to start fresh.
5. Start the app.

If it happens again, report it on [GitHub](https://github.com/foo-l/Exile-Emporium/issues) and attach `config.json.broken`. The file holds your account name, chat commands, file paths and, if you keep it, your price-check history; remove what you do not want to share.

## The app closes when it saves settings

If the app cannot write its settings file at all, for example because the disk is full or the folder is read-only, it quits. On Windows it first retries for up to a minute while another program, such as a virus scanner, has the file open. The app writes the new settings to a separate file first and replaces the settings file only when that worked, so a failed save leaves the old settings in place. Check the free disk space and the permissions of the config folder.
