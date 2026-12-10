import fs from "fs";
import path from "path";
import type { ServerResponse } from "http";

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
