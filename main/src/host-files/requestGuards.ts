import crypto from "crypto";
import fs from "fs";
import path from "path";
import type { IncomingMessage, ServerResponse } from "http";

const SESSION_COOKIE = "ee2-session";

/**
 * A new value at every start. The overlay and the tray link carry it in the
 * address of the page; the server answers with a cookie, and the routes that
 * read or change anything ask for that cookie. Programs and network hosts
 * that only know the port are refused.
 */
export const SESSION_TOKEN = crypto.randomBytes(32).toString("hex");

export function isSessionToken(
  candidate: string | undefined,
  token = SESSION_TOKEN,
): boolean {
  const given = Buffer.from(candidate ?? "");
  const expected = Buffer.from(token);
  return (
    given.length === expected.length && crypto.timingSafeEqual(given, expected)
  );
}

export function appPageUrl(port: number, token = SESSION_TOKEN): string {
  return `http://localhost:${port}/index.html?token=${token}`;
}

export function sessionCookie(token = SESSION_TOKEN): string {
  return `${SESSION_COOKIE}=${token}; HttpOnly; SameSite=Strict; Path=/`;
}

export function hasSession(
  headers: { cookie?: string },
  token = SESSION_TOKEN,
): boolean {
  return (headers.cookie ?? "").split(";").some((part) => {
    const [name, value] = part.trim().split("=");
    return name === SESSION_COOKIE && isSessionToken(value, token);
  });
}

/** True for the app's own page: it holds the session cookie and is not another site. */
export function isAppRequest(req: IncomingMessage): boolean {
  // the Vite dev server sends the requests from its own origin
  if (process.env.VITE_DEV_SERVER_URL) return true;
  return hasSession(req.headers) && isSameOriginRequest(req.headers);
}

/** Answers 403 and returns true when the request is not from the app's own page. */
export function refuseOthers(
  req: IncomingMessage,
  res: ServerResponse,
): boolean {
  if (isAppRequest(req)) return false;
  res.statusCode = 403;
  res.end();
  return true;
}

/**
 * Browsers attach Origin to every WebSocket handshake, so a page from another
 * site cannot pose as the app. Requests without Origin come from programs on
 * the machine, which this check does not try to stop.
 */
export function isSameOriginRequest(headers: {
  origin?: string;
  host?: string;
}): boolean {
  if (headers.origin === undefined) return true;
  try {
    return new URL(headers.origin).host === headers.host;
  } catch {
    return false;
  }
}

/** Maps a request URL to a file below `root`, or undefined if it leaves it. */
export function resolveInside(
  root: string,
  requestPath: string,
): string | undefined {
  let decoded: string;
  try {
    decoded = decodeURIComponent(requestPath.split(/[?#]/)[0]);
  } catch {
    return undefined;
  }
  const resolved = path.resolve(root, `.${path.sep}${decoded}`);
  return resolved.startsWith(path.resolve(root) + path.sep)
    ? resolved
    : undefined;
}

/** Streams a file, answering 404 instead of leaving the request open. */
export function serveFile(
  filePath: string | undefined,
  res: ServerResponse,
): void {
  const notFound = () => {
    res.statusCode = 404;
    res.end();
  };
  if (filePath) {
    fs.createReadStream(filePath).once("error", notFound).pipe(res);
  } else {
    notFound();
  }
}
