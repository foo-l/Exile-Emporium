import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { extname } from "node:path";
import {
  test as base,
  type Page,
  type Route,
  type WebSocketRoute,
} from "@playwright/test";
import type { IpcEvent } from "../../ipc/types";

/**
 * Stands in for everything behind the renderer: the main process (config
 * endpoint and event socket) and the sites reached through its proxy.
 * Nothing leaves the machine and no game or Electron is needed.
 */
export class FakeHost {
  /** events the page sent to the main process */
  readonly received: IpcEvent[] = [];
  /** every request the page made through the proxy */
  readonly proxied: Array<{ method: string; url: string; body: unknown }> = [];
  /** proxy requests no handler answered: a test fails if this is not empty */
  readonly unexpected: string[] = [];
  /** files the page uploaded, by the name the host stored them under */
  readonly uploads = new Map<string, Buffer>();
  /** pictures the page sent to be read */
  readonly pictures: Buffer[] = [];
  /** saved config returned by GET /config; null means first run */
  config: string | null = null;
  /** the loot filter file the host reads, sent when the page asks for it */
  lootFilter: string | null = null;
  listings = [listing("r1", 5, "exalted"), listing("r2", 1, "divine")];

  private socket?: WebSocketRoute;
  private readonly handlers: Array<[RegExp, (route: Route) => unknown]> = [];

  /** Sends an event to the page as the main process would. */
  emit(event: IpcEvent) {
    if (!this.socket) throw new Error("the page has not connected yet");
    this.socket.send(JSON.stringify(event));
  }

  /**
   * An item hotkey was pressed and the game put this text on the clipboard.
   * `target` names the hotkey's action; the default is the price check.
   */
  copyItem(
    clipboard: string,
    extra: {
      target?: string;
      focusOverlay?: boolean;
      ocrDraft?: boolean;
      ocrLogId?: string;
      fromScreen?: boolean;
      ocrNotice?: "press-again" | "reading";
    } = {},
  ) {
    this.emit({
      name: "MAIN->CLIENT::item-text",
      payload: {
        target: "price-check",
        clipboard,
        position: { x: 800, y: 450 },
        focusOverlay: true,
        ...extra,
      },
    });
  }

  /** Loads the app again, as after a restart, and waits until it has started. */
  async restart(page: Page) {
    const starts = () =>
      this.received.filter(
        (event) => event.name === "CLIENT->MAIN::update-host-config",
      ).length;
    const before = starts();
    await page.reload();
    await base.expect.poll(starts).toBeGreaterThan(before);
  }

  /** Answers proxied requests whose `host/path` matches; later calls win. */
  onProxy(pattern: RegExp, handler: (route: Route) => unknown) {
    this.handlers.unshift([pattern, handler]);
  }

  connect(socket: WebSocketRoute) {
    this.socket = socket;
    socket.onMessage((message) => {
      const event: IpcEvent = JSON.parse(String(message));
      this.received.push(event);
      if (
        event.name === "CLIENT->MAIN::read-loot-filter" &&
        this.lootFilter !== null &&
        event.payload.have !== this.lootFilter
      ) {
        this.emit({
          name: "MAIN->CLIENT::loot-filter",
          payload: { stamp: this.lootFilter, text: this.lootFilter },
        });
      }
    });
  }

  /** The host drops the connection; the page opens a new one after a second. (Code 1011: the page does not reconnect after a normal close.) */
  async dropSocket() {
    await this.socket?.close({ code: 1011 });
  }

  /** Stores an uploaded file under the hash of its contents, as the host does, and serves it back. */
  async handleUpload(route: Route) {
    const request = route.request();
    const name = new URL(request.url()).pathname.slice("/uploads/".length);
    if (request.method() !== "POST") {
      const body = this.uploads.get(name);
      return await route.fulfill(body ? { body } : { status: 404 });
    }
    const body = request.postDataBuffer()!;
    const stored = createHash("md5").update(body).digest("hex") + extname(name);
    this.uploads.set(stored, body);
    await route.fulfill({ json: { name: stored } });
  }

  async handleProxy(route: Route) {
    const request = route.request();
    const target = new URL(request.url()).pathname.slice("/proxy/".length);
    this.proxied.push({
      method: request.method(),
      url: target + new URL(request.url()).search,
      body: request.postDataJSON(),
    });
    const handler = this.handlers.find(([pattern]) => pattern.test(target));
    if (handler) return await handler[1](route);
    this.unexpected.push(`${request.method()} ${target}`);
    await route.fulfill({ status: 404, body: "" });
  }

  constructor() {
    this.onProxy(/\/api\/trade2\/data\/leagues$/, (route) =>
      route.fulfill({
        json: {
          result: [
            { id: "Standard", realm: "poe2", text: "Standard" },
            { id: "Hardcore", realm: "poe2", text: "Hardcore" },
          ],
        },
      }),
    );
    this.onProxy(/\/api\/trade2\/data\/stats$/, (route) =>
      route.fulfill({ json: tradeStats() }),
    );
    this.onProxy(/\/api\/trade2\/data\/items$/, (route) =>
      route.fulfill({ json: tradeItems() }),
    );
    // price overview service, in the format of the real one
    this.onProxy(
      /^api\.exiledexchange2\.dev\/proxy\/data\/item-drop/,
      (route) => route.fulfill({ path: "public/data/item-drop.json" }),
    );
    this.onProxy(
      /^api\.exiledexchange2\.dev\/proxy\/data\/namespaceMap/,
      (route) =>
        route.fulfill({
          json: {
            schemaVersion: 1,
            map: [{ ns: "ITEM", cx: true, url: "currency", type: "Currency" }],
          },
        }),
    );
    this.onProxy(
      /^api\.exiledexchange2\.dev\/proxy\/.+\/overviewData/,
      (route) => route.fulfill({ json: PRICE_OVERVIEW }),
    );
    this.onProxy(/\/api\/trade2\/search\//, (route) =>
      route.fulfill({
        json: {
          id: "query1",
          result: this.listings.map(({ id }) => id),
          total: this.listings.length,
        },
      }),
    );
    this.onProxy(/\/api\/trade2\/fetch\//, (route) =>
      route.fulfill({ json: { result: this.listings } }),
    );
    // bulk exchange: one seller for each currency the page offers to pay with
    this.onProxy(/\/api\/trade2\/exchange\//, (route) => {
      const have: string[] = route.request().postDataJSON().query.have;
      return route.fulfill({
        json: {
          id: "bulk1",
          total: have.length,
          result: Object.fromEntries(
            have.map((currency) => [currency, bulkListing(currency)]),
          ),
        },
      });
    });
  }
}

// Prices are in divine orbs. The app finds an entry by searching this text, so
// the key order of a line matters.
export const PRICE_OVERVIEW = {
  core: {
    rates: { exalted: 300, chaos: 40 },
    primary: "divine",
    secondary: "chaos",
  },
  itemOverviews: [
    {
      type: "Currency",
      lines: [
        {
          name: "Orb of Alchemy",
          primaryValue: 0.01,
          detailsId: "orb-of-alchemy",
          id: "alch",
          volumePrimaryValue: 17,
          maxVolumeCurrency: "chaos",
          maxVolumeRate: 49,
          sparkline: { totalChange: 12, data: [0, 3, 5, 4, 8, 10, 12] },
        },
      ],
    },
  ],
};

function bulkListing(currency: string) {
  return {
    id: currency,
    listing: {
      indexed: new Date(Date.now() - 3_600_000).toISOString(),
      offers: [
        {
          exchange: { currency, amount: 7 },
          item: { amount: 2, stock: 40 },
        },
      ],
      account: {
        name: `seller_${currency}`,
        online: { league: "Standard" },
        lastCharacterName: `char_${currency}`,
        current: true,
      },
    },
  };
}

function ndjson<T>(file: string): T[] {
  return readFileSync(`public/data/en/${file}`, "utf8")
    .split("\n")
    .filter(Boolean)
    .map((line) => JSON.parse(line));
}

// The trade site's stat list, rebuilt from the app's own data so that every
// stat the parser knows is also known to the (fake) trade site.
function tradeStats() {
  const byType = new Map<string, Array<{ id: string; text: string }>>();
  for (const stat of ndjson<{
    ref: string;
    trade?: { ids?: Record<string, string[]> };
  }>("stats.ndjson")) {
    for (const [type, ids] of Object.entries(stat.trade?.ids ?? {})) {
      const entries = byType.get(type) ?? [];
      byType.set(type, entries);
      for (const id of ids) entries.push({ id, text: stat.ref });
    }
  }
  return {
    result: [...byType].map(([id, entries]) => ({ id, entries })),
  };
}

function tradeItems() {
  const entries = ndjson<{ refName: string }>("items.ndjson").map((item) => ({
    type: item.refName,
  }));
  return { result: [{ id: "all", entries }] };
}

export function listing(id: string, amount: number, currency: string) {
  return {
    id,
    item: {
      w: 2,
      h: 4,
      icon: "",
      sockets: [],
      name: "Listed Item",
      typeLine: "Rider Bow",
      baseType: "Rider Bow",
      rarity: "Rare",
      ilvl: 60,
      identified: true,
      explicitMods: ["+57 to Accuracy Rating"],
    },
    listing: {
      indexed: new Date(Date.now() - 3_600_000).toISOString(),
      price: { amount, currency, type: "~price" },
      account: {
        name: `seller_${id}`,
        online: { league: "Standard" },
        lastCharacterName: `char_${id}`,
        current: true,
      },
    },
  };
}

export const test = base.extend<{ host: FakeHost }>({
  // auto: the app is loaded even for a test that only asks for `page`
  host: [
    async ({ page, baseURL }, use) => {
      const host = new FakeHost();
      const origin = new URL(baseURL!).origin;

      // hermetic: item icons and anything else off this origin is not fetched
      await page.route(
        (url) => url.origin !== origin,
        (route) => route.abort(),
      );
      await page.route("**/config", (route) =>
        route.fulfill({
          json: {
            contents: host.config,
            version: "0.0.0-test",
            updater: { state: "initial" },
          },
        }),
      );
      await page.route("**/proxy/**", (route) => host.handleProxy(route));
      await page.route("**/read-picture", (route) => {
        host.pictures.push(route.request().postDataBuffer()!);
        return route.fulfill({ status: 200 });
      });
      // by its path on this origin only: a proxied address may have /uploads/ in it too
      await page.route(
        (url) => url.origin === origin && url.pathname.startsWith("/uploads/"),
        (route) => host.handleUpload(route),
      );
      await page.routeWebSocket(/\/events$/, (socket) => host.connect(socket));

      await page.goto("/index.html");
      // the renderer pushes its host config once it has started
      await base.expect
        .poll(() =>
          host.received.some(
            (event) => event.name === "CLIENT->MAIN::update-host-config",
          ),
        )
        .toBe(true);

      await use(host);

      base.expect(host.unexpected, "unanswered proxy requests").toEqual([]);
    },
    { auto: true },
  ],
});

export { expect, type Locator, type Page } from "@playwright/test";

/** Starts the app again with the bulk listings switched on: off, a stack sends no search. */
export async function turnBulkListingsOn(page: Page, host: FakeHost) {
  // the overlay loses the focus to the game, which is when the config is saved
  await page.evaluate(() => window.dispatchEvent(new Event("blur")));
  const saved = () =>
    host.received.findLast(
      (event) => event.name === "CLIENT->MAIN::save-config",
    );
  await base.expect.poll(saved).toBeTruthy();
  const config = JSON.parse(
    (saved()!.payload as { contents: string }).contents,
  );
  config.widgets.find(
    (widget: { wmType: string }) => widget.wmType === "price-check",
  ).bulkApi = true;
  host.config = JSON.stringify(config);
  await host.restart(page);
}

/** Records the addresses the page opens in the browser instead of opening them. */
export async function recordOpenedPages(page: Page) {
  await page.evaluate(() => {
    const opened: string[] = [];
    Object.assign(window, { opened });
    window.open = (url) => {
      opened.push(String(url));
      return null;
    };
  });
  return async () =>
    await page.evaluate(
      () => (window as unknown as { opened: string[] }).opened,
    );
}
