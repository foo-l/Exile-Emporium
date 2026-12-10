import path from "path";
import { describe, expect, it } from "vitest";
import {
  isSameOriginRequest,
  resolveInside,
} from "../../main/src/host-files/requestGuards";

describe("isSameOriginRequest", () => {
  it("accepts the app's own page", () => {
    expect(
      isSameOriginRequest({
        origin: "http://127.0.0.1:51234",
        host: "127.0.0.1:51234",
      }),
    ).toBe(true);
  });

  it("accepts clients that send no Origin", () => {
    expect(isSameOriginRequest({ host: "127.0.0.1:51234" })).toBe(true);
  });

  it("rejects a page from another site", () => {
    expect(
      isSameOriginRequest({
        origin: "https://example.com",
        host: "127.0.0.1:51234",
      }),
    ).toBe(false);
    expect(
      isSameOriginRequest({
        origin: "http://127.0.0.1:9999",
        host: "127.0.0.1:51234",
      }),
    ).toBe(false);
  });

  it("rejects an Origin that is not a URL", () => {
    expect(isSameOriginRequest({ origin: "null", host: "127.0.0.1" })).toBe(
      false,
    );
  });
});

describe("resolveInside", () => {
  const root = path.resolve("/app/dist");

  it("resolves files below the root", () => {
    expect(resolveInside(root, "/index.html")).toBe(
      path.join(root, "index.html"),
    );
    expect(resolveInside(root, "/assets/a%20b.js?v=1")).toBe(
      path.join(root, "assets", "a b.js"),
    );
  });

  it("rejects paths that leave the root", () => {
    expect(resolveInside(root, "/../secret.txt")).toBeUndefined();
    expect(resolveInside(root, "/%2e%2e/%2e%2e/etc/passwd")).toBeUndefined();
    expect(resolveInside(root, "/assets/../../secret.txt")).toBeUndefined();
    expect(resolveInside(root, "/")).toBeUndefined();
  });

  it("rejects malformed escapes", () => {
    expect(resolveInside(root, "/%E0%A4%A")).toBeUndefined();
  });
});
