/** Passed by the permission dialog's Restart button to the app it starts. */
export const AFTER_RESTART_FLAG = "--after-permission-restart";

export function hasRestartMark(argv: string[]): boolean {
  return argv.includes(AFTER_RESTART_FLAG);
}

/** The arguments Electron gives `app.relaunch` for a restart without the mark. */
export function plainRelaunchArgs(argv: string[]): string[] {
  return argv.slice(1).filter((arg) => arg !== AFTER_RESTART_FLAG);
}

/** The arguments for the restart from the dialog: the mark is added once. */
export function markedRelaunchArgs(argv: string[]): string[] {
  return [...plainRelaunchArgs(argv), AFTER_RESTART_FLAG];
}
