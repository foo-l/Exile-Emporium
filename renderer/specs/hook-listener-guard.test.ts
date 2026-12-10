import { describe, expect, it, vi } from "vitest";
import { guardHookListener } from "../../main/src/shortcuts/guardHookListener";

describe("guardHookListener", () => {
  it("passes the event through when the listener succeeds", () => {
    const logger = { write: vi.fn() };
    const listener = vi.fn();
    guardHookListener(logger, "Test", listener)("event");
    expect(listener).toHaveBeenCalledWith("event");
    expect(logger.write).not.toHaveBeenCalled();
  });

  it("logs a thrown error instead of propagating it", () => {
    const logger = { write: vi.fn() };
    const guarded = guardHookListener(logger, "Test", () => {
      throw new Error("boom");
    });
    expect(() => guarded(undefined)).not.toThrow();
    expect(logger.write).toHaveBeenCalledTimes(1);
    expect(logger.write.mock.calls[0][0]).toMatch(
      /^error \[Test\] Error: boom/,
    );
  });

  it("logs a repeated error once and a different error again", () => {
    const logger = { write: vi.fn() };
    const error = new Error("repeated");
    let thrown: unknown = error;
    const guarded = guardHookListener(logger, "Test", () => {
      throw thrown;
    });
    guarded(undefined);
    guarded(undefined);
    expect(logger.write).toHaveBeenCalledTimes(1);
    thrown = "not an Error";
    guarded(undefined);
    expect(logger.write).toHaveBeenLastCalledWith("error [Test] not an Error");
  });
});
