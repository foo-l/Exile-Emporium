---
title: XP Tracker
---

*Idea for widget mostly taken from [PoE-Leveling-Guide](https://github.com/JusKillmeQik/PoE-Leveling-Guide/?tab=readme-ov-file#experience-tracker) (Didn't see a poe2 version, and my computer struggles with ahk for some reason)*

This widget tracks and compares your current level to the current area's monsters level to track what experience multiplier you have.

## Requirements

The widget reads the game's log file, `Client.txt`. Reading it is off by default; see [Settings](#settings).

The app reads only the lines the game adds while the app runs. Two lines matter to this widget:

- The zone and its monster level come from the debug line `Generating level N area "ZONE" with seed N`. Towns and hideouts are ignored.
- Your level comes from the chat line `NAME (CLASS) is now level N`. The app matches this line in its own language, so the app language must be the same as the game language.

**GeForce NOW.** Through GeForce NOW the game runs on a remote computer and writes `Client.txt` there, so your computer has no log to read. Type the area level in the widget's **Area** field instead (see [Usage](#usage)). It stays until you change it or restart the app; in maps that is once per waystone tier. With log reading on, the app's log says so: `The game runs through GeForce NOW, which keeps Client.txt on the remote computer. The XP tracker and the client log get no data.`

What the app keeps from the log:

- By default, nothing. The app reads each new line, updates the widget and discards the line.
- When **Enable experimental features** and **Item Data Collection** are both on in General settings, the app also writes the events it recognizes to `client-log.ndjson`: zone changes, level-ups and deaths with the character name, passive tree changes, NPC dialogue lines and a few others. It does not write other players' chat messages. The file goes to the Item Data output folder, which is the `csv-data` folder inside the config folder unless you set another one. Its format is described in [Client Log Parser](/features/client-log).

## Background

> *Specific numbers related to XP are based on data gathered by the speedrunner [CrimsonCasts](https://www.youtube.com/@CrimsonCasts)([twitch](https://www.twitch.tv/crimsoncasts))*

In PoE2 you gain experience by killing monsters. The experience gained is based on how much experience the monster grants as a base times a multiplier based on a formula which factors in the player's level and the monster's level.

The player gains 100% of the experience for killing a monster given they have close enough player level to the monster's level. This area can be considered the "safe zone". The safe zone formula is the same [as in PoE1](https://www.poewiki.net/wiki/Experience#Experience_penalties), but it is set to 0 if the player level is greater than the monster's level.

![Formula: safe zone equals 3 plus player level divided by 16, rounded down, when the player level is at most the monster level; otherwise 0](/images/safeZoneFormula.svg)

```tex
SafeZone = \begin{cases}
  \lfloor 3 + \frac{PlayerLevel}{16}\rfloor & PlayerLevel \leq MonsterLevel \\
  0 & PlayerLevel > MonsterLevel
\end{cases}
```

When the player is outside of the "safe zone", the experience gained is reduced. Exile Emporium uses a formula close to the PoE1 one, tuned to match the [data](https://discord.com/channels/1327009865008152576/1327009867902357576/1415958443172565115) gathered by [CrimsonCasts](https://www.youtube.com/@CrimsonCasts) (the link needs a Discord account):

```tex
Multiplier = \max\left(1\%, \left(\frac{PlayerLevel + 5}{PlayerLevel + 5 + Diff^{2.5}}\right)^{1.3}\right)
```

`Diff` is the level difference between you and the monsters, minus the safe zone.

What is measured and what is not (checked on 2026-12-12, game version 1.0.0):

- The game does not publish this formula. The numbers come from players who counted the experience of single kills during early access.
- A public sheet of such counts, ["Mob EXP"](https://docs.google.com/spreadsheets/d/e/2PACX-1vQXAkfpqYLhtwR5cZW7-Zw1od1oornJvdVsCAYuZn7Cp7arCUCuEwv6TsE4935ghXc7U157IjgbFc4_/pubhtml), has rows for players at or below the area level, in areas of level 10 and 42. The formula above reproduces them: a level 31 player in a level 42 area gets 13.75% in both. The guide [How To: Campaign EXP](https://mobalytics.gg/poe-2/profile/guythatdies/guides/how-to-campaign-exp) gives the same formula.
- No measurement was found for a player above the monster level, for the 1% floor, for areas above level 70 or for level 95 and higher.
- The patch notes of version 1.0.0 say that the experience gained throughout the campaign was adjusted. They name no change of the penalty, and no counts from 1.0 were found.

An asterisk appears after "Exp" when the area level is above 70 or your level is 95 or higher. These numbers have not been tested in PoE2, and PoE1 has extra experience penalties at high levels that the app does not model. Waystone tiers 1 to 16 are area levels 65 to 80, so the asterisk shows from tier 7.

## Settings

Turn on **Allow reading of Client.txt file**. The same setting is in the "Leveling" tab and in General settings.

![The PoE log file setting with a path ending in Client.txt, and the unchecked box Allow reading of Client.txt file](/images/LevelingSettings1.png)

The XP widget appears in the overlay menu only while this setting is on.

Leave the log file path empty to let the app look in the default install folders. Enter the path when the app cannot find the file, or when it finds two (for example a standalone and a Steam install). Errors such as `No log file found` or `Found 2 log files` show in the "Debug" section of the settings.

**Show experience gain percentage** hides or shows the "Exp" value.

![The checked box Show experience gain percentage](/images/LevelingSettings2.png)

## Usage

To open, click the "XP" button on the main overlay window, or press its hotkey: set one under **Settings > Hotkeys**, in the row "Experience Tracker" (none by default). The hotkey shows and hides the widget without opening the overlay, for example to hide it on the login screen.

With **Allow reading of Client.txt file** on, the widget hides by itself while the log shows the login server (the start of the game, the character selection, a disconnect) and comes back when a character enters an area. Without the log the app cannot know whether a character is in the game: through GeForce NOW the log stays on the remote computer, so use the hotkey there.

![The overlay menu bar with an XP button next to the search button](/images/mainWidget.png)

This will open the widget at the bottom of the screen, next to the abilities panel in the PoE2 UI. The widget stays on screen when the overlay is closed, until you hide it. The [stopwatch](/features/widgets#stopwatch) follows different rules.

![The XP widget showing level 14, Exp 100.0% and Over 3](/images/XpWidget.png)

The buttons of the widget (hide, edit, move) and its level and area fields take clicks only while the overlay is open: press the overlay key first (`Shift + Space` by default). While the overlay is closed, clicks go to the game, so the buttons are not shown then.

- Left most number is the current player level
  - This will auto update when leveling up
  - It resets to 1 when you enter the first zone of Act 1, since only a new character can be there
  - It can be manually set by selecting and typing in the current player level
    - Or by clicking and using scroll wheel, like all other number input fields
- "Area" is the area level, the monster level of the zone
  - The log sets it when you enter a zone. Where the log is not read, type it: the number stays until you change it, the log sets it again or you restart the app. In maps that is once per waystone tier ([tiers and area levels](#background)).
  - Typing a number turns the numbers from grey to colour and hides the hint to turn on log reading. Nothing is read from the game or the screen.
- "Exp" is the current experience multiplier
- The right most number, "Over", is the number of levels over the "ideal" player level for this zone
  - Ideal player level is basically the lowest player level vs the current monster level without getting any XP penalties

The overall goal would be to keep the "Exp" multiplier at 100% to not lose out on any XP. This boils down to just always staying in the safe zone.

To take it a step further, try to stay where "Over" is always at 0 or 1. This means the player gains the most possible XP for the current player level, without losing any via the XP penalty. The example would be, the player is at level 14 in a level 14 zone, and a monster killed gives them 100 XP, this is "Over" of 3. If that same level 14 player were in a level 17 zone, "Over" of 0, the player would still be getting 100% of the XP, but each monster kill would give maybe 160 XP instead of 100 (fake numbers here). This ensures getting the most XP possible, while not losing out on any, with the only downside being always underleveled so the content is generally more difficult.
