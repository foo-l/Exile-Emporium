---
title: There are no stats to select from when price checking
---

# There are no stats to select from when price checking

If the price check shows no stats, or only the basic properties of a weapon or armour, the app found no modifier lines it could use in the copied text.

## Check what the game copies

Hover the item in the game, press the copy keys yourself and paste into a text editor. With **Item copy mode** "Plain" (the default), the copy keys are `Ctrl + C`. With "Advanced descriptions" they are `Ctrl` + the game's show-mods key + `C`; that is `Ctrl + Alt + C` for most players. The pasted text should contain the item's modifier lines.

If the modifier lines are there when you press the keys yourself, the app presses different keys. If they are missing, another program may use the key combination; see [Nothing happens](/troubleshooting/nothing-happens).

## The show-mods key

The show-mods key is the game's "show advanced item descriptions" key. The app presses it only in the "Advanced descriptions" item copy mode. The app reads it from the game's config file, `poe2_production_Config.ini`, when the app starts and when you change the **PoE config file** setting. If it cannot find or read the key, it uses `Alt`. After you change the key in the game, restart the app: it does not read the file again on its own.

Open the overlay (`Shift + Space` by default), click the cog button, open **Debug** and look for these lines:

- `Failed to find game configuration file in the default location.` The app did not find the file. Set **PoE config file** in **General** to its full path.
- `Failed to read game configuration file.` The file at that path could not be read. Check the path.
- `Failed to read key: ...` or `Failed to read modifier key: ...` The show-mods key is one the app cannot press, for example a mouse button. Bind it to a keyboard key in the game.

When the setting is empty, the app looks for the file here. These paths come from the code and have not been checked on real installs:

| System | Path |
| --- | --- |
| Windows | `Documents\My Games\Path of Exile 2\poe2_production_Config.ini` |
| Linux | `~/Documents/My Games/Path of Exile 2/poe2_production_Config.ini` |
| Linux, Steam (Proton) | `~/.local/share/Steam/steamapps/compatdata/2694490/pfx/drive_c/users/steamuser/Documents/My Games/Path of Exile 2/poe2_production_Config.ini` |
| macOS | `~/Library/Application Support/Path of Exile 2/Preferences/poe2_production_Config.ini` |

On Linux, if both files exist, the app uses neither and logs the "Failed to find" line. Set the path yourself.

## Plain mode

**Item copy mode** "Plain", the default, presses only `Ctrl + C`, without the show-mods key. As the setting's hint says, if the copied text lacks modifier details, turn on "Advanced Mod Descriptions" in the game's options, or choose "Advanced descriptions".
