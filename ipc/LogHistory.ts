// characters of log kept by the main process and by each interface
export const LOG_HISTORY_LIMIT = 200_000;

/** The newest lines of `log` within the limit, starting at a whole line. */
export function trimLogHistory(log: string): string {
  if (log.length <= LOG_HISTORY_LIMIT) return log;
  const kept = log.slice(-LOG_HISTORY_LIMIT);
  return kept.slice(kept.indexOf("\n") + 1);
}
