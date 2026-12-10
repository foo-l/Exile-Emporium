import type { Logger } from "../RemoteLogger";

// uiohook-napi aborts the process (NAPI_FATAL_IF_FAILED) when a listener
// throws, so the error never reaches the uncaughtException handler. Log it
// instead. Each distinct error is logged once: a listener that fails on every
// mousemove would otherwise flood the unbounded log history.
export function guardHookListener<E>(
  logger: Pick<Logger, "write">,
  tag: string,
  listener: (e: E) => void,
): (e: E) => void {
  const seen = new Set<string>();
  return (e) => {
    try {
      listener(e);
    } catch (error) {
      const text =
        error instanceof Error ? (error.stack ?? error.message) : String(error);
      if (seen.has(text)) return;
      seen.add(text);
      logger.write(`error [${tag}] ${text}`);
    }
  };
}
