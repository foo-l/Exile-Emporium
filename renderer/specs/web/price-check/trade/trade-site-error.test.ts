import { describe, expect, it } from "vitest";
import {
  readTradeJson,
  TradeSiteError,
} from "@/web/price-check/trade/TradeSiteError";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status });
const html = (status = 200) =>
  new Response("<html>Just a moment...</html>", { status });

const failure = (response: Response) =>
  readTradeJson(response).catch((e: unknown) => e);

describe("readTradeJson", () => {
  it("returns the data of a good answer", async () => {
    await expect(readTradeJson(json({ id: "q1" }))).resolves.toEqual({
      id: "q1",
    });
  });

  it("keeps the message of the site's own error, whatever the status", async () => {
    for (const status of [200, 400, 429]) {
      const err = await failure(
        json({ error: { code: 2, message: "Query is too complex." } }, status),
      );
      expect(err).not.toBeInstanceOf(TradeSiteError);
      expect((err as Error).message).toBe("Query is too complex.");
    }
  });

  it("names a web page instead of data", async () => {
    const err = (await failure(html())) as TradeSiteError;
    expect(err).toBeInstanceOf(TradeSiteError);
    expect(err).toMatchObject({ kind: "page", status: 200 });
    expect(err.message).not.toMatch(/JSON/);
  });

  it("names a status that is not OK and carries no error of the site", async () => {
    for (const response of [
      html(503),
      json({}, 500),
      new Response("", { status: 403 }),
    ]) {
      const err = (await failure(response)) as TradeSiteError;
      expect(err).toBeInstanceOf(TradeSiteError);
      expect(err.kind).toBe("status");
      expect(err.message).toContain(String(response.status));
    }
  });

  it("names a 401 as a missing login, with or without the site's own error", async () => {
    const unauthorized = { error: { code: 8, message: "Unauthorized" } };
    for (const response of [json(unauthorized, 401), html(401)]) {
      expect(await failure(response)).toMatchObject({
        kind: "login",
        status: 401,
      });
    }
  });

  it("names a 429 without a wait time", async () => {
    const err = (await failure(html(429))) as TradeSiteError;
    expect(err).toMatchObject({ kind: "limit", status: 429 });
    expect(await failure(json({}, 429))).toMatchObject({ kind: "limit" });
  });
});
