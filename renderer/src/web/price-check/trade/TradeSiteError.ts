/**
 * What went wrong with an answer of the trade site that carries no error of
 * its own: a web page instead of data, a status that is not OK, or a 429
 * without a wait time (with one, it is a RateLimitWaitError). A 401 is "login"
 * even with the site's own error, which only says "Unauthorized".
 */
export type TradeSiteErrorKind = "page" | "status" | "limit" | "login";

export class TradeSiteError extends Error {
  constructor(
    readonly kind: TradeSiteErrorKind,
    readonly status: number,
  ) {
    super(
      kind === "page"
        ? "The trade site answered with a web page instead of data"
        : `The trade site answered with status ${status}`,
    );
    this.name = "TradeSiteError";
  }
}

/** The data of an answer; throws the message of the site's own error, or a TradeSiteError. */
export async function readTradeJson<T>(response: Response): Promise<T> {
  if (response.status === 401) throw new TradeSiteError("login", 401);
  let body: { error?: { message?: string } | null } | null;
  try {
    body = await response.json();
  } catch {
    if (response.status === 429) throw new TradeSiteError("limit", 429);
    throw new TradeSiteError(response.ok ? "page" : "status", response.status);
  }
  if (body?.error) throw new Error(body.error.message);
  if (!response.ok) {
    throw new TradeSiteError(
      response.status === 429 ? "limit" : "status",
      response.status,
    );
  }
  return body as T;
}

/** The site's own words for a search above its complexity limit; they are English on every trade host seen. */
export function isTooComplex(message: string): boolean {
  return message.toLowerCase().includes("too complex");
}
