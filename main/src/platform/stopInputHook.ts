import type { Logger } from "../RemoteLogger";

interface InputHook {
  stop: () => void;
}

// An input event that uiohook-napi delivers while Node shuts down aborts the
// process, so the hook is stopped before that.
export function stopInputHook(
  hook: InputHook,
  logger: Pick<Logger, "write">,
): void {
  try {
    hook.stop();
  } catch (error) {
    logger.write(`error [uIOhook] Could not stop the input hook: ${error}`);
  }
}

export function stopInputHookOnQuit(
  app: { on: (event: "will-quit", listener: () => void) => unknown },
  hook: InputHook,
  logger: Pick<Logger, "write">,
): void {
  app.on("will-quit", () => {
    stopInputHook(hook, logger);
  });
}
