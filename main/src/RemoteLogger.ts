import type { ServerEvents } from "./server";

// characters of log kept for clients that connect later
export const HISTORY_LIMIT = 200_000;

export class Logger {
  history = "";

  constructor(private server: ServerEvents) {}

  write(message: string) {
    message = `[${new Date().toLocaleTimeString()}] ${message}\n`;
    this.history += message;
    if (this.history.length > HISTORY_LIMIT) {
      const kept = this.history.slice(-HISTORY_LIMIT);
      this.history = kept.slice(kept.indexOf("\n") + 1);
    }
    this.server.sendEventTo("broadcast", {
      name: "MAIN->CLIENT::log-entry",
      payload: { message },
    });
  }
}
