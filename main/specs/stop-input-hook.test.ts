import { describe, expect, it, vi } from "vitest";
import {
  stopInputHook,
  stopInputHookOnQuit,
} from "../src/platform/stopInputHook";

describe("stopInputHookOnQuit", () => {
  it("stops the input hook on will-quit, not before", () => {
    const on = vi.fn();
    const hook = { stop: vi.fn() };

    stopInputHookOnQuit({ on }, hook, { write: vi.fn() });
    expect(on).toHaveBeenCalledWith("will-quit", expect.any(Function));
    expect(hook.stop).not.toHaveBeenCalled();

    on.mock.calls[0][1]();
    expect(hook.stop).toHaveBeenCalledTimes(1);
  });
});

describe("stopInputHook", () => {
  it("logs a failed stop instead of throwing", () => {
    const write = vi.fn();
    const hook = {
      stop: () => {
        throw new Error("UIOHOOK_FAILURE");
      },
    };

    expect(() => stopInputHook(hook, { write })).not.toThrow();
    expect(write).toHaveBeenCalledTimes(1);
    expect(write).toHaveBeenCalledWith(
      "error [uIOhook] Could not stop the input hook: Error: UIOHOOK_FAILURE",
    );
  });
});
