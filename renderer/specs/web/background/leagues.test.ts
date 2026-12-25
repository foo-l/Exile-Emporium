/**
 * Leagues: the trade site's league list, and which saved leagueId survives it.
 */
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { Host } from "@/web/background/IPC";
import type { Config } from "@/web/Config";

// Leagues.ts calls poeWebApi(), which the shared Config mock does not export.
vi.unmock("@/web/Config");

const league = (id: string) => ({ id, realm: "poe2", text: id });
// Recorded from www.pathofexile.com/api/trade2/data/leagues on 2026-12-11.
const LIVE = { result: [league("Standard"), league("Hardcore")] };
// The shape during a challenge league; not recorded.
const WITH_CHALLENGE = {
  result: [
    ...LIVE.result,
    league("Dawn of the Hunt"),
    league("HC Dawn of the Hunt"),
  ],
};

// Recorded from the same address later on 2026-12-11, after the 1.0 release:
// the challenge league now comes first.
const CHALLENGE_FIRST = {
  result: [
    league("Conquerors of Wraeclast"),
    league("HC Conquerors of Wraeclast"),
    ...LIVE.result,
  ],
};

const reply = (body: unknown, status = 200) =>
  ({
    ok: status < 300,
    status,
    headers: new Headers({ "retry-after": "60" }),
    json: async () => body,
  }) as unknown as Response;

/** A fresh Leagues.ts and Config.ts, with the saved config changed by `saved`. */
async function start(saved: Partial<Config>, ...replies: Response[]) {
  vi.resetModules();
  // Config.ts imports RelatedItems.vue, which starts Prices.ts; its requests stay pending.
  vi.mocked(Host.proxy).mockImplementation((url) =>
    String(url).endsWith("/leagues")
      ? Promise.resolve(replies.shift()!)
      : new Promise(() => {}),
  );
  // The registry first: Config.ts and help/tips.ts import each other through it.
  await import("@/web/overlay/widget-registry");
  const config = await import("@/web/Config");
  // updateConfig sets the page font size.
  vi.stubGlobal("document", {
    documentElement: { style: {}, classList: { toggle: () => {} } },
  });
  config.updateConfig({ ...config.defaultConfig(), ...saved });
  const { useLeagues } = await import("@/web/background/Leagues");
  return { leagues: useLeagues(), AppConfig: config.AppConfig };
}

const leagueRequests = () =>
  vi
    .mocked(Host.proxy)
    .mock.calls.map(([url]) => String(url))
    .filter((url) => url.endsWith("/leagues"));

// The first import of Config.ts loads every widget and takes about 10 s.
beforeAll(() => start({}), 60_000);

afterEach(() => {
  vi.mocked(Host.proxy).mockReset();
  vi.unstubAllGlobals();
});

describe("useLeagues", () => {
  it.each<[Config["language"], string]>([
    ["en", "www.pathofexile.com/api/trade2/data/leagues"],
    ["ru", "ru.pathofexile.com/api/trade2/data/leagues"],
  ])("language %s requests %s, once per load", async (language, url) => {
    const { leagues } = await start({ language }, reply(LIVE));
    await leagues.load();
    expect(leagueRequests()).toEqual([url]);
  });

  it("loads the list again from the new trade site when the language changes", async () => {
    const { leagues, AppConfig } = await start(
      { language: "en" },
      reply(LIVE),
      reply(LIVE),
    );
    await leagues.load();

    AppConfig().language = "ru";
    await vi.waitFor(() => expect(leagueRequests()).toHaveLength(2));

    expect(leagueRequests()[1]).toBe(
      "ru.pathofexile.com/api/trade2/data/leagues",
    );
  });

  it("keeps the list of the newest load when an older load answers last", async () => {
    const { leagues } = await start({ leagueId: "Standard" });
    const answer: Array<(response: Response) => void> = [];
    vi.mocked(Host.proxy).mockImplementation((url) =>
      String(url).endsWith("/leagues")
        ? new Promise<Response>((resolve) => answer.push(resolve))
        : new Promise(() => {}),
    );

    const older = leagues.load();
    const newer = leagues.load();
    answer[1](reply(CHALLENGE_FIRST));
    await newer;
    answer[0](reply(LIVE));
    await older;

    expect(leagues.list.value.map((l) => l.id)).toEqual(
      CHALLENGE_FIRST.result.map((l) => l.id),
    );
    expect(leagues.isLoading.value).toBe(false);
  });

  it("stays loading when an older load answers while the newest is running", async () => {
    const { leagues } = await start({ leagueId: "Standard" });
    const answer: Array<(response: Response) => void> = [];
    vi.mocked(Host.proxy).mockImplementation((url) =>
      String(url).endsWith("/leagues")
        ? new Promise<Response>((resolve) => answer.push(resolve))
        : new Promise(() => {}),
    );

    const older = leagues.load();
    void leagues.load();
    answer[0](reply(LIVE));
    await older;

    expect(leagues.list.value).toEqual([]);
    expect(leagues.isLoading.value).toBe(true);
  });

  it("has no selectedId until the list loads", async () => {
    const { leagues } = await start({ leagueId: "Hardcore" }, reply(LIVE));
    expect(leagues.selectedId.value).toBeUndefined();
    await leagues.load();
    expect(leagues.selectedId.value).toBe("Hardcore");
    expect(leagues.selected.value).toEqual({
      id: "Hardcore",
      realm: "pc-ggg",
      isPopular: true,
    });
    expect(leagues.list.value.map((l) => l.id)).toEqual([
      "Standard",
      "Hardcore",
    ]);
  });

  it.each([
    ["the live list", "Standard", LIVE],
    ["a challenge league listed", "Dawn of the Hunt", WITH_CHALLENGE],
    [
      "the challenge league listed first",
      "Conquerors of Wraeclast",
      CHALLENGE_FIRST,
    ],
  ])("an ended league, with %s, falls back to %s", async (_, id, list) => {
    const { leagues, AppConfig } = await start(
      { leagueId: "Old League" },
      reply(list),
    );
    await leagues.load();
    expect(AppConfig().leagueId).toBe(id);
  });

  it.each(["Foo (PL12345)", "Ruthless Foo"])(
    "keeps the private league %s, with no prices",
    async (leagueId) => {
      const { leagues, AppConfig } = await start({ leagueId }, reply(LIVE));
      await leagues.load();
      expect(AppConfig().leagueId).toBe(leagueId);
      expect(leagues.selected.value?.isPopular).toBe(false);
    },
  );

  it.each([
    ["a 503", reply({}, 503), "The trade site answered with status 503"],
    [
      "a web page",
      {
        ok: true,
        status: 200,
        headers: new Headers(),
        json: async () => JSON.parse("<html>"),
      } as unknown as Response,
      "The trade site answered with a web page instead of data",
    ],
    [
      "an error body",
      reply({ error: { code: 3, message: "Rate limit" } }),
      expect.any(String),
    ],
    ["an empty list", reply({ result: [] }), expect.any(String)],
  ])("%s sets error and keeps leagueId", async (_, failure, error) => {
    const { leagues, AppConfig } = await start(
      { leagueId: "Old League" },
      failure,
      reply(LIVE),
    );
    await leagues.load();
    expect(leagues.error.value).toEqual(error);
    expect(leagues.isLoading.value).toBe(false);
    expect(AppConfig().leagueId).toBe("Old League");

    // Retry: one more request, and the ended league is replaced.
    await leagues.load();
    expect(leagueRequests()).toHaveLength(2);
    expect(leagues.error.value).toBeNull();
    expect(AppConfig().leagueId).toBe("Standard");
  });
});
