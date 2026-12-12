---
title: Chat commands
---

Allows you to send arbitrary text to the chat with a hotkey. Set the commands in Settings → Chat.

Each command has a text, a hotkey and a **press Enter** switch. With the switch on, the text is sent. With it off, the text is only typed into the chat box. The text goes through the clipboard, so it replaces what you had copied.

A new install has `/hideout` on `F5` and `/exit` on `F9`, and four more commands without a hotkey. The screenshot shows hotkeys a user added; it is from an older version that did not have the chat key setting.

![The Chat settings page with six chat commands, such as /hideout, each with a hotkey](/images/ChatMacros.png)

**Key that opens chat in game**, at the top of the page, must match your chat key in the game. It is `Enter` by default.

#### List of available commands ####

[https://www.poewiki.net/wiki/Chat_console](https://www.poewiki.net/wiki/Chat_console)

#### Special rules ####

- Text that starts with `@last`, will be sent to the character of the last whisper received/sent.

   ```txt
   Last whisper received: @From UltraSkillPlayer: Thank you.
   Command: @last Good luck!
   Sent text: @UltraSkillPlayer Good luck!
   ```

- Text that ends with `@last`, `@last` will be replaced with the character name of the last whisper received/sent.

   ```txt
   Last whisper received: @From UltraSkillPlayer: Can I visit your Toucan hideout?
   Command: /invite @last
   Sent text: /invite UltraSkillPlayer
   ```

#### FAQ ####

1. - Q: Something doesn't work, what text was sent to the game?
   - A: Open chat with your chat key (`Enter` by default), and then press `ArrowUp` key two times.
2. - Q: How to leave party?
   - A: Use `/kick MyCharacterName`, don't forget to update character name each time you create or change it.
3. - Q: I want to chain commands and send them by one hotkey.
   - A: This is not allowed by PoE ToS: one key press may send one action to the game.
