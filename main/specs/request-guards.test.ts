import path from "path";
import { describe, expect, it } from "vitest";
import {
  appPageUrl,
  hasSession,
  isSameOriginRequest,
  isSessionToken,
  resolveInside,
  SESSION_TOKEN,
  sessionCookie,
} from "../src/host-files/requestGuards";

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

  it("keeps backslash and drive-letter paths inside the root", () => {
    // these leave the root only with Windows paths; the Windows CI job runs them for real
    for (const requestPath of [
      "/..%5C..%5Csecret.txt",
      "/C:%5CWindows%5Cwin.ini",
    ]) {
      const resolved = resolveInside(root, requestPath) ?? root + path.sep;
      expect(resolved.startsWith(root + path.sep), resolved).toBe(true);
    }
  });

  it("rejects malformed escapes", () => {
    expect(resolveInside(root, "/%E0%A4%A")).toBeUndefined();
  });
});

describe("session token", () => {
  const token = "a".repeat(64);

  it("is long, random text made at start", () => {
    expect(SESSION_TOKEN).toMatch(/^[0-9a-f]{64}$/);
  });

  it("accepts only the exact token", () => {
    expect(isSessionToken(token, token)).toBe(true);
    expect(isSessionToken("a".repeat(63), token)).toBe(false);
    expect(isSessionToken("b".repeat(64), token)).toBe(false);
    expect(isSessionToken("é".repeat(64), token)).toBe(false);
    expect(isSessionToken(undefined, token)).toBe(false);
    expect(isSessionToken("", token)).toBe(false);
  });

  it("puts the token in the address of the app page", () => {
    expect(appPageUrl(51234, token)).toBe(
      `http://localhost:51234/index.html?token=${token}`,
    );
  });

  it("finds its cookie among others", () => {
    const cookie = sessionCookie(token).split(";")[0];
    expect(hasSession({ cookie }, token)).toBe(true);
    expect(hasSession({ cookie: `theme=dark; ${cookie}; x=1` }, token)).toBe(
      true,
    );
  });

  it("refuses requests without the cookie or with another value", () => {
    expect(hasSession({}, token)).toBe(false);
    expect(hasSession({ cookie: "theme=dark" }, token)).toBe(false);
    expect(
      hasSession(
        { cookie: sessionCookie("b".repeat(64)).split(";")[0] },
        token,
      ),
    ).toBe(false);
  });

  it("keeps the cookie away from scripts and other sites", () => {
    expect(sessionCookie(token)).toContain("HttpOnly");
    expect(sessionCookie(token)).toContain("SameSite=Strict");
  });
});
