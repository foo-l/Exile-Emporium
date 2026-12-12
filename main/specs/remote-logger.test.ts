import { describe, expect, it } from "vitest";
import { LOG_HISTORY_LIMIT as HISTORY_LIMIT } from "@ipc/LogHistory";
import { createFakeServer } from "./fake-server";

describe("Logger", () => {
  it("keeps only the newest log lines, each whole", () => {
    const { logger } = createFakeServer();
    const line = "info " + "x".repeat(995);
    for (let i = 0; i < (HISTORY_LIMIT / 1000) * 2; i++) logger.write(line);
    logger.write("info last");

    expect(logger.history.length).toBeLessThanOrEqual(HISTORY_LIMIT);
    expect(logger.history.length).toBeGreaterThan(HISTORY_LIMIT / 2);
    expect(logger.history).toMatch(/^\[[^\]]+\] info x/);
    expect(logger.history).toMatch(/info last\n$/);
  });
});
