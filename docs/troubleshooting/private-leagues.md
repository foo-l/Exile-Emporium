---
title: Private Leagues
---

# Private leagues

Searching a private league needs you to be signed in to the trade site. You sign in through the app's built-in browser; the app's trade requests use that browser's cookies. This flow has not been tried in the fork.

1. Open the settings and go to **Price check**. Type the league name in the field **or Private League** (example: `My League (PL12345)`). The app then shows a reminder to sign in.

   ![The Price check settings with the league list and the field Or Private League filled with PL77825](/images/private-league-setting.png)

2. On the same page, turn on **Enable builtin browser**. The settings then show the warning "I am aware that future releases can potentially contain malicious code that can steal my POESESSID." POESESSID is your trade site session, which the built-in browser keeps after you sign in.

   ![The Price check settings with the options Enable builtin browser and Use bulk exchange API, and an orange warning about the POESESSID](/images/builtin-browser.png)

3. Price check an item and press the **Trade** part of the trade button. The trade site opens in the built-in browser. Sign in there.

   ![The price check window with the Trade button circled](/images/builtin-browser-button.png)

   ![The trade site Sign in page in the built-in browser, with the price check window on its right](/images/sign-in.png)

Price trends and currency rates are not available in a private league: the app downloads price data only for the leagues the trade site lists.
