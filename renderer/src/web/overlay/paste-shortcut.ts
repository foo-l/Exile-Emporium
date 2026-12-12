/** The key that pastes: the host system is read from the browser's user agent. */
export function pasteShortcut(userAgent: string) {
  return /Macintosh|Mac OS X/.test(userAgent) ? "Cmd + V" : "Ctrl + V";
}
