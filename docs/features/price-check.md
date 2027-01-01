---
title: Price Check
---

<!-- omit in toc -->

## Price Check

Generally the main feature people use Exile Emporium for, this allows you to search the [Trade Site](https://www.pathofexile.com/trade2) for items similar to yours.

This page itself is not describing **how** to price check, and is instead attempting to describe what all the various elements of the price check UI do & how to use them.

For a shorter description, see [Quick Start](/guide/quick-start)

<!-- omit in toc -->

## Table of Contents

- [Controller button](#controller-button)
- [Overview](#overview)
- [Window Header](#window-header)
- [Name Block](#name-block)
- [Item Properties](#item-properties)
- [Item Editor](#item-editor)
  - [Augments](#augments)
    - [Auto-Apply](#auto-apply)
  - [Catalysts](#catalysts)
- [Stat Filters](#stat-filters)
  - [Basic Structure](#basic-structure)
  - [Stat Search](#stat-search)
  - [Rules for Ticked Stats](#rules-for-ticked-stats)
  - [Tags](#tags)
  - [Pseudos](#pseudos)
  - [Property Filters](#property-filters)
  - [Uniques](#uniques)
  - [Timeless Jewels](#timeless-jewels)
  - [Changed Values](#changed-values)
  - [Hidden Filters](#hidden-filters)
- [Additional Filters/Info](#additional-filters-info)
- [Online Filters](#online-filters)
- [Trade Link](#trade-link)
- [Search Results](#search-results)
- [Rate Limit](#rate-limit)
- [Recent Price Checks](#recent-price-checks)
- [What You Wear](#what-you-wear)
- [Loot Filter Rule](#loot-filter-rule)

## Controller button

Experimental, not tried with a controller. In **Settings → Hotkeys**, click **Press a controller button**, then press one button on the controller, or two together, and release. While the game has the focus, that press does what the price-check hotkey does (the one without **Open without auto-hide**), whether or not that hotkey is set. Holding the button does not repeat it. A button that is already down when the app first sees the controller, or sees it again after it dropped out, does not count: release it and press again. **Clear** turns it off.

- The game receives the same press, so choose a combination the game does not use, such as two buttons you never hold together.
- The button names are those of the standard controller layout. A controller with another layout may show other names.
- The window closes when the mouse pointer moves away, as with the hotkey. A controller moves no pointer, so close it with its button or by the next price check.

## Overview

The screenshot is from an older version: the "Rune" tag is now called "Augment".

![The price check window of a pair of rare boots, with stat filters and a list of trade results, next to the game inventory](/images/RareCheck.png)

After a price check or item check the item's copied text is still on the clipboard, and in Path of Building for Path of Exile 2 Ctrl + V in the Items tab makes an item from it (checked in Path of Building's source, not tried in the program); this does not work through GeForce NOW, where no text is copied.

<!-- no toc -->

1. [Window Header](#window-header)
   - It includes the selected league, the Divine Orb exchange rate and a button to close the window
2. [Name Block](#name-block)
   - The item class or base type (or the unique's name), and the corrupted state of the item
3. [Item Properties](#item-properties)
   - Various filters (see below) for the item's properties, such as sockets, item level, and quality. These are typically the filters on the left side of the trade site
4. [Item Editor](#item-editor)
   - Appears on certain items, allows adding socketables & changing catalyst type
5. [Stat Filters](#stat-filters)
   - All the various stat filters
6. [Additional Filters/Info](#additional-filters-info)
   - Some switches for hidden stat filters & information on what modifiers contribute to stat filters
7. [Online Filters](#online-filters)
   - Available after searching, filters from the "online" section of the trade site
8. [Trade Link](#trade-link)
   - Link directly to the search used
9. [Search Results](#search-results)
   - List of results from the trade site, with a couple columns of information
10. [Rate Limit](#rate-limit)
    - Component to view current rate limit status

## Window Header

![Window header with the exchange rate open](/images/windowHeader.png)

Shows the selected trade league, the price of a Divine Orb in your primary base currency, and a close button. Click the league name to open the price check settings and change the league. Click the exchange rate to see what 0.1 to 0.9 Divine Orbs are worth.

The rate comes from the price data the app loads from upstream's price service, `api.exiledexchange2.dev`, which serves poe.ninja data. Change the primary base currency in the price check settings.

When no prices could be loaded for the selected league, the exchange rate is replaced by the label **No price data**, and its tooltip says so. This is usual on the first day of a league, when the price service has no prices yet; it also shows when the service cannot be reached. Price estimates and trends are missing until the service has prices, and the app asks again while you check items, at the latest after half an hour. Searches on the trade site do not depend on the price service.

For currency and other items traded on the Currency Exchange, a line under the price trend says so and when the app loaded the prices, for example "Currency Exchange via poe.ninja · updated 14:05". A load from an earlier day shows its date.

## Name Block

![Name block set to the item class](/images/namePlate.png)
![Name block set to the base type and to corrupted](/images/namePlate2.png)

Displays the item class or the base type on the left and the corruption status on the right. Clicking the left part switches between searching by item class and by base type. Clicking the right part switches between corrupted and not corrupted.

For a unique, the left part shows the unique's name, and clicking it does nothing.

## Item Properties

![Item property filters](/images/itemProps.png)

Almost all the various filters on the left panel of the trade site. Basically any that are not dependent 100% on the stat filters like DPS & defense stats.
They can be enabled/disabled by clicking on them, and any that display a number can be changed via clicking the number and entering a new value or clicking a scrolling.

Current filters, as labelled in the window:

- Sockets (gem sockets)
- Map Tier
- Points (awarded ascendancy points)
- Area Level
- Rarity (normal, magic and rare items): the Normal, Magic and Rare buttons pick the rarity the search asks for; with none lit, it asks for any non-unique item. Click the lit button again to turn it off
- Item Level
- Req. Level
- Stock
- Sockets (augment sockets)
- Level (gem level)
- Quality
- Unidentified Tier, or Unidentified
- Unrevealed Modifiers (the number of "Desecrated Prefix" and "Desecrated Suffix" lines)
- Foil Unique
- Mirrored or Not Mirrored
- Sanctified or Not Sanctified
- Victorious, Cowardly or Deadly (the Ultimatum reward hint)

## Bulk Listings

Bulk listings are off by default, because the trade site now shows them only after a login. For a stackable item, such as a currency, the window then says so and offers the **Trade** button, which opens the search on the trade site. The price trend above does not need them.

To turn them on:

1. In **Settings > Price check**, turn on **Enable builtin browser** and, below it, **Use bulk exchange API (requires login)**, then press **Save**.
2. Price check a currency and press **Trade**. Sign in in the browser that opens beside the window.
3. Price check the item again.

Without a login, the window shows [The trade site asks for a login](/troubleshooting/#the-trade-site-asks-for-a-login).

With bulk listings on, the window lists the bulk listings of the trade site. The three buttons next to **Matched** choose the currency the listings are priced in. Hover one to see what a unit costs when you pay in that currency, and what that is in the other two, so you can tell which way of paying is cheapest. Your choice stays for the next searches of the same item.

A grey line above the table gives the price of one unit, for example "1 × Orb of Alchemy = 3.5", with the icon of the selected currency. It is the median of the listings shown in the table, not the cheapest one: the cheapest listings can be price fixing. Hover the line to see how many listings the median comes from. The line follows the selected currency and is empty until listings have loaded.

Next to it are the lowest and the highest price of one unit in the table and the number of sellers. "few listings" means fewer than five sellers. The copy button copies the price of one unit as a price note, for example `~b/o 7/2 exalted` for 3.5: a price that is not a whole number is written as a fraction, rounded by at most half a percent. A price shown in a greater or perfect currency has no copy button. Whether the game takes a fraction in a note was not tried in Path of Exile 2. How much of the item was traded per hour on the Currency Exchange is shown with the price trend above.

## Item Editor

![The item editor with the augment list](/images/itemEditor.png)

Allows adding augments into the sockets of weapons and armour, or applying catalysts to rings, amulets, and jewels. It is not available for uniques. Hover the socket or catalyst icon to the right of the stats toggle to open it.

The **main purpose** of this is to check if it is worth adding some augment or catalyst to an item **before** spending the currency on it. The editor shows the estimated cost of the augments or catalysts at its top. The cost is shown only inside the editor.

A stat that an augment or catalyst from the editor changes shows the icon of that augment or catalyst next to its value:

![Attacks per Second with the icon of the augment that raised it](/images/attackSpeedInc.png)

### Augments

![Augment categories and sockets](/images/augments.png)

Augments can be viewed in a couple different categories, then able to be applied by selecting an augment and clicking the socket to apply it to. This will update all the stat filters to account for the new modifier. If there is already a socket with an augment, clicking on it with a selected augment will replace the existing one & remove its stats from the filters.

#### Auto-Apply

For certain socketables that are used extremely frequently, you can choose to have them auto-applied to specific item categories, item type (weapon, armour, caster) or all items. The general idea is most martial weapons will, by default, want to socket in Greater Iron Runes, so it can show that DPS without socketing them (useful when IDing random rares). Alternatively, when crafting a lot of one general item, you can auto apply the socketables you plan to use to check if it is good enough to use them on.

![The "Save for:" list](/images/auto-apply.png)

At the bottom of the item editor is the section for saving currently applied augments. The "Save for:" dropdown selects which items these augments are applied to: the item's class, Caster Weapons (wands and staves), Martial Weapons, Armours, or Default (all items). Narrower choices take precedence over broader ones (for example, if Martial Weapons has augment A saved and the class Swords has augment B, checking a sword applies augment B).

Nothing is saved on a new install. Saved augments are applied only to non-unique items whose sockets are all empty.

"Save" stores the augments now in the sockets for the selected choice. "Clear Saved" removes the saved augments of the selected choice, removes the augments you added in the editor, and applies whatever saved set still matches the item.

To clear saved augments without price checking an item, open the price check settings, expand "Advanced settings" at the bottom, and click the `x` next to an entry under "Saved Augments".

![Saved augments in the price check settings](/images/augmentRemoveSettings.png)

### Catalysts

![The catalyst list](/images/catalyst.png)

Catalysts can be applied to rings, amulets, and jewels to increase some of the modifiers on them. Since these are applied in common increments, there is a simple selector at the top to choose how much quality to apply, at common breakpoints. The cost calculation for these assumes you are very unlucky and only get 1 quality per catalyst. Statistically for 20 quality this is almost impossible so assume the cost will be less than what is displayed.

## Stat Filters

![The stat filters of a weapon: Total DPS and Physical DPS checked, other stats unchecked, with tier tags](/images/itemStats.png)

Each stat filter corresponds to (usually) one stat filter line on the trade site. There are a couple special cases but save for pseudos, it should almost match.

### Basic Structure

![One stat filter: 30% reduced Attribute Requirements, unchecked, with the Explicit and Tier 2 tags and the value 30](/images/singleStatFilter.png)

As a baseline, all stat filters have a checkbox to enable or disable the filter, the text of the filter, and min/max boxes to edit the values used. The arrow keys change the number in a box by one step (0.01 for a stat with decimals). While Shift is held they go to the next ten, or the next tenth for a stat with decimals: from 37 up to 40, for example. For a stat with a known range the tens are counted from its lowest value.

The min/max filters will usually be filled in with only 1 value to start, indicating it will match any stats with that value or better. It does have some additional functionality for making it easier to interact with.

- Selecting an empty cell will fill it with the default min/max based on your selected stat-fill type, exact or %.
- You can right click a cell to empty it quickly.
- When a cell has the number selected (highlighted) the scroll wheel can be used to increment or decrement the value, to allow not having to use the keyboard.
- Under the boxes, when the pointer is over the row, small numbers offer this item's value and, with advanced descriptions, the worst roll of the modifier's tier. Click one to put it in the box. On a row without tags, such as Total DPS, they are to the left of the boxes. The app remembers that choice for the stat and shows it outlined next time, except on items it searches at once; click it again to go back to the fill.
- The pin that shows next to the tags, when the pointer is over the row, makes a rule for the stat: **Always tick for** the item's category, **Always tick** or **Never tick**. See [Rules for Ticked Stats](#rules-for-ticked-stats). On a row without tags the pin is to the left of the boxes.
- With **Settings > General > Large controls** the pin, the small numbers and the other buttons of a row do not show with the pointer. Click the line with the tags, or the three dots of a row without tags, to open them; a click on the stat's name or a box opens them too.
- With the keyboard, Space ticks or unticks the stat that has the focus and Enter starts the search.
- Stats that add skill levels, such as "+3 to Level of all Spell Skills", always start at the item's value.
- **Change this stat**, the two arrows next to the pin when the pointer is over the row, opens a search in place of the stat's name. Pick another stat and the row becomes that stat: it keeps its number, its MIN and MAX and its tick, and loses the tier and the small numbers, which described the old modifier. Use it when a screen read took a line for another stat. Escape or a click elsewhere leaves the row as it was, and a click on the stat's name still only ticks the row. Property rows such as Total DPS, hidden filters and rows with a choice have no such button.
- **Add a stat**, under the last row, adds a stat the item does not have. The row comes ticked, with the cursor in MIN; leave both boxes empty to ask only that a listing has the stat. Nothing is searched until you search. An added row belongs to the tab it was added in, is left out of the stash search text, and is gone at the next check of an item; untick it to leave it out of a search, or take it out of the list with **Remove this stat**, the cross next to the two arrows.

### Stat Search

**Change this stat** and **Add a stat** use the same search, which works like the stat filters of the trade site.

- Type words of the stat in any order, without minding capitals or accents: `life max` finds "# to maximum Life". The texts are in the language of your item data.
- A stat is listed once for each kind of modifier that can have it, with the kind on the right. The kinds come in the trade site's order: pseudo, explicit, implicit, fractured, desecrated, augment, enchant, crafted, skill, sanctum. When you change a row, the row's own kind comes first.
- The start of a kind's name is a word too: `life impl` lists only implicit modifiers.
- In one kind the shortest text comes first, and at most 50 lines are listed: add a word to narrow the list.
- Pick a line with a click, or with the arrow keys and Enter. Enter takes the first line.
- Where a stat of the item itself and a stat of the character have the same text, such as accuracy on a weapon, the item's own is marked **local**. Some twenty other texts belong to two stats that the list cannot tell apart; they are two equal lines.
- Stats the list already has are not offered again. Stats that need a choice from a list on the trade site, and wordings such as "reduced" in place of "increased", are not offered.

### Rules for Ticked Stats

A rule decides whether the row of a stat starts ticked, in place of the app's own choice. For example, "Always tick for Wand" on spell damage ticks that row on every wand you check, and "Never tick" on light radius leaves it unticked on every item.

- Making a rule also ticks or unticks the row at once. You can still tick or untick it by hand for one search.
- A row with a rule keeps its pin in view; hover the pin to see the rule. **Forget rule** in the same menu removes it.
- A new rule replaces the rules of that stat that already hold for the item. Rules for other item categories stay. If both a "tick" and an "untick" rule hold for an item, the stat starts unticked.
- Rules also change the first search of an item that the app searches at once.
- A stat with an **Always tick** rule stays ticked when the app leaves rows unticked to fit the trade site's limit ([Query is too complex](/troubleshooting/complex-query#what-the-app-does-by-itself)).
- Rules never apply to hidden filters. The app keeps the newest 100 rules, and **Settings > Price check** lists and deletes them.

### Tags

![The tags Fractured and Tier 1 under a stat filter](/images/statTags.png)

A tag under each stat filter names the kind of modifier it comes from, such as explicit, implicit, augment, fractured, desecrated or pseudo. When several modifiers add up to one filter, the tag shows how many (for example `explicit x 2`). Property filters have no tag, and uniques show no tag for explicit and pseudo stats.

With advanced descriptions, the row also says whether the modifier is a prefix or a suffix, and shows the range its value can roll at the modifier's tier, for example 41–60 (hover it for the tier; tier 1 is the best tier of the item class). Property rows, rows fed by several modifiers, a plain copy and a screen read do not say prefix or suffix.

A plain copy and a screen read carry no tiers. For them the app works out the tier from the value, where only one tier fits, and shows it as an estimate: **≈ Tier 3** in a dashed frame, with that tier's range. A click opens the same list of tiers. The estimate is only shown; it changes nothing in the search. Many rows get none, because a wrong tier would be worse:

- the stat can come from more than one modifier of the base type, for example life or increased armour on armour (a modifier with two stats gives them too), or attack speed on a weapon;
- the value fits two tiers that the item level allows, or no tier;
- the item is unique or sanctified, is a ring or an amulet with quality, or has a modifier that raises other modifiers;
- the item was read from the screen and the line can also be a rune, an implicit modifier or a corruption: the read does not tell them apart. So on armour and weapons read from the screen many rows show none, and on corrupted items all.

An item from before a change of the game's tiers can get the tier its value has today. For certain tiers, use advanced descriptions.

Click a tier tag to list every tier of that modifier for this base type: the range of its values and the item level it needs. The item's own tier is bold, and tiers its item level is too low for are grey. The list comes from the game data of version 1.0.1.2.2 and may lag behind a patch. It opens only when the item's tier and range match that data, and never for uniques, jewels or modifiers of several lines; then the tag is plain text or says that the tiers are not known. Turn off **Settings > Price check > Always show tier** to show only tiers 1 and 2.

A thin line along the bottom of a row that has such a range shows how good the roll is within its tier: empty at the tier's worst roll, full at its best. Hover it for the percentage. Where a lower number is better, the lowest number fills the line. Rows with two values, such as "Adds 5 to 82 Lightning Damage", and uniques have no line.

Below the stat filters of a rare item, a line such as "Open: 1 prefix, 2 suffixes" says how many modifiers the item can still get. It needs advanced descriptions, and shows for weapons, armour, jewellery, belts, quivers, jewels, relics and tablets that are not corrupted, mirrored or sanctified.

### Pseudos

A pseudo filter adds up every modifier of the item that counts toward one pseudo stat of the trade site, such as total Elemental Resistance. Pseudos fit stats like resistances, where many items differ only in which resistance they have. The modifiers of the item keep their own filters, and the pseudo filters come after them as one more choice. A pseudo filter starts unticked, because its number is a sum and not a line of the item: tick the ones you want to search for. A sum of a single modifier that would show the same number is left out.

### Property Filters

![The property filters of a weapon: Physical DPS checked, Attacks per Second and Critical Hit Chance unchecked](/images/weaponFilters.png)

Some rows are properties of the item, not modifiers: Physical DPS, Attacks per Second, Critical Hit Chance, Armour, Evasion Rating and others. They are the weapon and equipment filters of the trade site.

The Elemental DPS row also has a button for each kind of elemental damage the item deals, and "Any":

![Elemental DPS with the buttons Any and Lightning](/images/elementalDamage.png)

- Click a damage type to search with the DPS of that type only. The search then leaves out every item that adds damage of another elemental type, even a small amount.
- Right-click a damage type to leave out items with other elemental damage without asking for a minimum Elemental DPS.

### Uniques

![A slider under a stat of a unique, set from 10 to 15](/images/uniqueSlider.png)

A stat of a unique that can roll a range has a slider under it. The slider shows the range and where this item's roll is in it; drag it to set the minimum or maximum of the filter. A stat that not every copy of the unique has is tagged `variant`.

### Timeless Jewels

A price check of a **Heroic Tragedy** or an **Undying Hate** shows what the jewel changes: for each of the 60 jewel sockets of the passive tree, which notable in the ring becomes which. A socket is named by the notable nearest to it, with the class whose start is nearest. Point at a line for the stats of the new notable.

- **Wanted notables or stats**: type what you look for, with commas between ("firedancer, cold resistance"). Only the sockets that give one of them stay, the best first. The words are kept for the next jewel.
- The pin keeps a socket at the top, for the sockets your build uses. To find one, type the full name of a notable of your tree in the same box.
- A keystone in the ring becomes the keystone that belongs to the name on the jewel. The number decides everything else.

The search asks for the same number under any name, because jewels with one number differ only in that keystone. **Any name** and the name of your jewel, under the stat, switch between the two. On 2027-01-01 one number had no uncorrupted listing under its own name and 2 under any.

What it does not show:

- what an Undying Hate does to the small passives (Tribute), and the notable that a desecrated modifier of the jewel adds;
- notables that can only be anointed: 11 of them stand inside a ring, and it is not known to us whether the jewel changes them;
- which jewel is best for your build. A build planner does that; the card links to one, [Solved Exile](https://app.solvedexile.com/poe2?timeless=1), which has nothing to do with this app.

The names are in English in every language of the app. The data is for the passive tree of game version 1.0; after a change of the tree the results are wrong until the app's data is made again. A misread number from a screen read gives the results of another jewel, so compare the number in the corner with the item. Everything is worked out in the app, without a request. Timeless Jewel calculations by [FrZRyZe](https://github.com/FrZRyZe/poe2-timeless-jewels). Checked against the published example and against three sockets of another calculator, not in the game.

### Changed Values

![The label Q 20% next to a value](/images/qualityNotice.png)

The label "Q 20%" next to Armour, Evasion Rating, Energy Shield, Total DPS or Physical DPS means the value is calculated for 20% quality, or for the item's own quality when that is higher. It shows on items that are not corrupted, mirrored or sanctified.

### Hidden Filters

Some filters are hidden by default because they rarely help the search, such as a roll that cannot vary. A hidden filter shows a crossed-out eye; hover it to see why it is hidden.

## Additional Filters/Info

Below the stat filters:

- **Collapse** hides the stat filters.
- **Show hidden only** (or **Show explicit only**) appears when some filters are hidden and shows how many, for example **Show hidden only (2)**. Turned on, it lists only the hidden filters instead of the others; turn it off to go back.
- **Mods** shows which modifiers of the item add to each filter.
- **Copy stash search text** copies a text for the search box of the game's stash, made from the ticked modifiers. Paste it there to highlight the items that have all of them, with any values. A modifier that the game words differently for one value ("an additional Projectile", "2 additional Projectiles") is found only in the wording your item has. Hover the button to see the text.

The text holds the words of each modifier in the language of the item, without the numbers. The game's search takes at most 250 characters, so modifiers are dropped from the end of the list when the text would be longer. Sums (pseudo filters) and properties such as Total DPS are never in it, because they are not modifier lines of an item. Next to the button, a line such as "4 not in the text" counts the ticked filters that are not in it.

## Online Filters

The number after **Matched** has a "+" when the trade site stopped counting, at 100,000 matches. The site then sorts only a part of the result, and cheaper listings can be missing from its top.

The app notices this and searches again with a price ceiling, the lowest price among the first listings. A smaller result is sorted whole, so its listings are the cheapest of all; they are shown first, before the ones the site gave. While the result under the ceiling is still too large the ceiling is halved, three searches at most. They count towards the trade site's limit like any other search, and nothing extra is sent for a result the site sorted itself.

The number stays orange when the app cannot say that the rows shown are the cheapest:

- no ceiling gave a result the site sorted whole: the listings under the lowest ceiling are shown first;
- fewer than 20 listings were under the ceiling: they come first, but the rows after them can still miss some;
- the second search could not be made, for example at the trade site's limit: the list is the site's own.

Hover the number for the reason and for the complexity the trade site gave the search. **Trade** opens the search whose listings are shown, so after such a correction the page has the price ceiling in it. See [Query is too complex](/troubleshooting/complex-query#how-complexity-works).

As soon as you search, the button next to "Matched" shows the listing type (Instant, Online or Offline), the price limit, and the league when it differs from the selected one. Its tooltip lists everything that is set, including the listed-since time. While the list loads the button cannot be used. Hover it to change the listing type and the other options of the "online" section of the trade site.

The three icons between "Matched" and that button are the Exalted Orb, the Chaos Orb and the Divine Orb. Click one to search only the listings priced in it, and click it again for any currency. Each change is one search; a search made in the last five minutes is shown again without asking the trade site.

Hover a price in the list to see its worth in the other two currencies, from the rates the app has loaded.

Under the currencies is **Max. price**, the buyout price limit of the trade site: "up to 20" with Divine Orb chosen shows only listings priced at 20 divine or less. The unit stands next to the field. With any currency, or Exalted and Divine, the trade site compares in Exalted Orbs (its "Exalted Orb Equivalent"), so the limit is in exalted. The limit is applied when you press Enter or leave the field, not on each key, so typing "150" makes one search. An empty field removes the limit. When you change the currency, the limit keeps its worth: 20 divine becomes 6000 exalted at a rate of 300. It is rounded up to three digits. Without a rate for the currency the limit is left out, and it comes back with the first currency. A new item starts without one, and the button shows it, for example "≤ 20 div". When no listing is that cheap, the list says so. The field is not in the settings.

## Trade Link

The "Trade" button opens the search on the trade site in your default browser. Right-click it to copy the link. With the built-in browser on, "Trade" opens the search in the built-in browser and the arrow button next to it opens your default browser.

## Search Results

The results list shows the price and how long ago the item was listed, plus columns that depend on the item: stock, item level, gem level, gem sockets, quality, and the seller when "Show seller" is on in the settings.

A grey line above the table gives the typical asking price, for example "Typical asking price: 12 exalted". It is the middle price of the first ten sellers, each counted once at their lowest price, without offline sellers and your own listings. A listing under half of it is dimmed and marked "low": it is likely price fixing. The line is left out with fewer than three sellers, for stacks, and when the listings are in different currencies that cannot be compared: before the price data has loaded or in a league without price data. A listing in a currency the price data has no price for is not counted then. It uses only the listings the search returned.

Next to it are the lowest and the highest price of the same sellers, including listings marked "low", and the number of sellers, for example "1–15 · sellers: 6". "few listings" means the price rests on fewer than five sellers. The copy button copies the typical price as a price note, for example `~b/o 12 exalted`, to paste into the note of the item in your stash. It only fills the clipboard; nothing is sent to the game.

When you search with ticked modifiers, the **Stats** column compares each listing with your item: a green arrow counts the modifiers that are better, a red one those that are worse, and "=" means all are equal. Only modifiers that can be read and compared count; damage per second, defences and pseudo stats do not.

When the item has many stats, the window scrolls: the **Search** button stays at the bottom, and a search scrolls to its listings.

To see the item of a listing, hold Shift and hover its row (the price check settings can also show it without Shift, or never). Modifiers you searched for have a check mark and the difference to your item: green with a plus is better, red with a minus is worse. Searched modifiers the item does not have are listed below. For an instant buyout the last line is the gold fee.

When a search finds fewer than five listings, a **Broaden the search** row appears above the table. **−10 %** lowers the minimum of every ticked stat by 10 %, **−20 %** lowers it by 20 %; where lower is better, such as reload time, the maximum is raised instead. Whole numbers stay whole and are rounded to the looser side. **Exact** goes back to the values before the first click. Each click changes the filters and searches once, and the row says what was loosened. The app never loosens a search by itself. Bulk listings have no such row.

- The round arrow next to the number of matches searches again. The app otherwise reuses an answer for five minutes.
- **Load 10 more** under the list asks for the next listings, up to the 100 the trade site returns for a search. Each click is one request.
- The star saves the search, with the price on screen, for later: see [Saved searches](/features/widgets#saved-searches).

## Rate Limit

The trade site limits how many searches you can make. Click the "Rate limiting" button to see the current limits and queues. It turns red when searches have to wait. When a search would have to wait more than a moment, the app does not send it. A grey "Search limit reached" box counts down the seconds, and Retry is enabled when the count reaches zero. The countdown never starts a search by itself.

## Recent Price Checks

With **Keep the item text of the last 5 price checks** on in the price check settings, the overlay's widget menu lists the last five items you price checked, newest first. Click one to check it again, as if you had pasted its text. **Clear** empties the list.

## What You Wear

**I wear this** at the top of a price check keeps the item for its slot: helmet, body armour, gloves, boots, belt, amulet, ring, weapon or off-hand (shields, bucklers, foci and quivers). A new item replaces the kept one. For rings the app keeps two and replaces the older; a ring of the same name as the new one goes first, so a ring you changed replaces its own earlier copy. Flasks, charms and jewels have no slot here, an unidentified item cannot be kept, and neither can an item read from the screen.

When you check another item for the slot, **Against what you wear** lists what changes if you swap: the difference in each stat, green for better and red for worse, and in the damage per second, defences and other computed values both items have. "gained" and "lost" mark a stat only one of the items has. The same stat on several lines is added up, and a stat with two numbers, such as "Adds 5 to 82 Lightning Damage", is compared by its average. The defences and the physical damage are those at 20 % quality, as in the filters. The app does not know your build: it compares the two items, not your character. With two weapons, only one is kept.

With a kept item, a button beside the **Stats** heading of the listings changes what they are compared with: the item you checked or the one you wear. Only the stats you searched for are compared, so a stat of your own item that is not in the search is not counted as lost. The comparison sends no request.

Instead of keeping each item by hand, you can take the worn gear from Path of Building for Path of Exile 2. There, open **Import/Export Build**, press **Generate** and copy the code. In **Settings > Price check**, paste it under **Worn gear from Path of Building** and press **Import**. The list below the button says for each slot which item was taken, how many of its lines the app could not read, or why nothing was taken. **Save** keeps the items in place of the ones kept for the same slots; slots without an item stay as they are, and a code with one ring leaves the newest kept ring in the second place.

- The app takes the items of the active item set: main hand, off-hand, helmet, body armour, gloves, boots, belt, amulet and two rings. Swap weapons, a second wielded weapon, flasks, charms and jewels are left out.
- It calculates nothing for the build: no damage, no defences of the character. The items are compared one with the other, as above.
- The code has no damage per second for a weapon, so an imported weapon is compared by its modifiers only. On an item with increased modifier magnitudes, the numbers of its other modifiers are lower than in the game, because the code keeps them without the increase.
- The code is read on your computer and is not saved. Links, such as those of pobb.in, are refused: the app opens none.
- Path of Building writes the items in English, so the import works only with English as the game language.

The import was tested with a code made by hand after Path of Building's source and, on 2027-01-01, with two codes players had published for Path of Building and Solved Exile: 18 of their 20 slots came in. The other two were a second weapon, which the import leaves out, and a unique shield on a base it no longer has.

The kept items are listed in **Settings > Price check**, where you can delete them. They stay on this computer and are not part of **Settings as text**. After you change the game language, keep the items again: a text in another language cannot be read.

## Loot Filter Rule

Type the full path of your loot filter (a file that ends in `.filter`) in **Settings > General > Loot filter file**. A price check then has a line under the item's name that says which rule of the filter decides about the item: "Shown by the rule at line 412" or "Hidden by the rule at line 980". Click it to read the rule. "No rule matches" means that the game shows the item. The app only reads the file; it never changes it, and the search stays the same.

Filters are usually in the folder of the game's config file; [no stats](/troubleshooting/no-stats#the-show-mods-key) lists that folder for each system.

An item's text does not hold everything a filter can ask for. The app checks `BaseType`, `Class`, `Rarity`, `ItemLevel`, `Quality`, `Sockets` (the number only), `StackSize`, `WaystoneTier`, `Corrupted`, `Mirrored` and `Identified`. It cannot check any other condition, for example `AreaLevel`, `DropLevel`, `Height` or `Width`, nor the rules of a file that the filter loads with `Import`. An earlier rule that depends on one of these is listed under "May be decided earlier by" with its line number and the condition. The same happens when the item's text lacks the value, such as the stack size of a bow. With the game in another language than English, or for an item read from the screen, `Class` can be checked only for the item classes the app has a confirmed English name for. For an item read from the screen, `Rarity` cannot be checked, because the app guesses it, and a `Quality`, `Corrupted`, `Mirrored` or `Unidentified` line counts only when it was read: a missing one proves nothing.

The rule is that of the item as you copied it: an item you have identified or changed since it dropped may have matched another rule on the ground.

This was tested with short filter texts written by hand, not with a filter from a filter site and not against the game. In a GeForce NOW session the filter file is on the cloud machine, so you need a copy of it on your own computer.
