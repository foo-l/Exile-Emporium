---
title: Too Complex Query
---

# Query is too complex

The trade site refused the search because it has too many filters:

![The price check error Trade site request failed: Query is too complex, with Retry and Browser buttons](/images/complex.png)

Below the error, the app also shows "Use fewer filters or log in with builtin browser" and a link to this page.

The trade site's message says that signing in raises the limit. You can also make the search smaller, or open it on the trade site in your normal browser.

- **Sign in.** In **Settings > Price check**, turn on **Enable builtin browser** (read the warning it shows) and press **Save**. Then press **Open in browser** in the error box: the trade site opens in the app's built-in browser. Sign in, then press **Retry**. With the option off, **Open in browser** opens your default browser, where signing in does not help the app.

  ![The Price check settings with the options Enable builtin browser and Use bulk exchange API, and an orange warning about the POESESSID](/images/builtin-browser.png)

  The app sends its trade requests with the built-in browser's cookies.
- **Use fewer filters.** Uncheck some stats, then press **Search** again.
- **Use your normal browser.** Right-click the **Trade** button to copy the search link, then paste it into your browser. Or open the link directly:
  - With **Enable builtin browser** off (the default), the **Trade** button opens your default browser.
  - With it on, the button is split: **Trade** opens the built-in browser and the arrow next to it opens your default browser.

![The Trade button with the open-in-browser icon](/images/tradeButton.png)

## What the app does by itself

Before it shows this error, the app sends the search once more without the trade site's "one listing per seller". That filter costs 10 points of complexity and does not change which items match: the app joins most listings of one seller itself, so a seller with several prices can fill more than one row. When the second search is accepted you see its listings, and the number after **Matched** says so when you hover it. The error shows only when the search is too complex without that filter too.

## How complexity works

Measured on 2026-12-31 for a player who is not logged in: the trade site accepts a search up to a rating of 100. A search by category costs 35, and the filters the app adds by default to the search of a rare item (not corrupted, not mirrored, not sanctified, rarity, one listing per seller) cost 35 more. Each ticked stat costs 5; the first of the weapon or armour values (DPS, attacks per second, critical hit chance) costs 10 and each further one 5. So about six ticked rows fit, or eight after the app has left out "one listing per seller". The site can change these numbers at any time.

The trade site rates how complicated each search is to run, and refuses one over its limit. Every ticked stat and every option adds to the rating, and some cost more than others: a weighted sum costs a lot, for example.

Hover the number after **Matched** to see the rating of your search and the highest one the app has seen since it started. Mageblood's filter for duplicate legacies is one of the expensive ones, so it starts unticked while **Enable builtin browser** is off.
