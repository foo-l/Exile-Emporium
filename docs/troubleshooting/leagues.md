---
title: Failed to load leagues
---

# Failed to load leagues

When the app starts, it asks the trade site for the list of leagues. If that fails, the price-check window shows:

> **Failed to load leagues**\
> The league list is needed to choose a league for searches. The trade site may be down, in maintenance, or showing a check. Press "Retry" to load the list again.\
> Make sure the realm is not under maintenance. Also try clicking on the "Browser" button, you may need to complete a CAPTCHA there.

The box has two buttons:

- **Retry** asks for the league list again.
- **Browser** opens the league list address of the trade site in the app's built-in browser.

The **Price check** page in the settings shows the same title with "Price check an Item, and follow the instructions in the error description there." and only a **Retry** button.

## What to do

1. Check that the trade site opens in your normal browser and is not in maintenance.
2. Price check an item and press **Browser**. If the page shows a check (a CAPTCHA, or a short wait), complete it. When you see the text of the league list, press **Retry**.
3. If **Browser** shows nothing after a while, the problem is the network connection. Restarting the computer has helped some players.

## Reports from upstream players

These come from players of the upstream projects and have not been checked in this fork:

- The trade site uses Cloudflare's bot protection, especially at league start. It can block the app's requests when it suspects a bot.
- After completing the check in the browser, some players had to repeat it about every 15 minutes. Changing the IP address or contacting GGG support were the lasting fixes they reported.
- VPN and [DNS](https://github.com/SnosMe/awakened-poe-trade/issues/1038#issuecomment-1691780513) settings caused this for some players.
