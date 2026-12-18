/**
 * Whom the preview page talks to while editing a section: the same rules as the site widgets'
 * host (`WidgetHost` in `@decocms/blocks/widget`) and the Studio channel. Exact origins only (the
 * binding's `studioOrigins()`), the parent window only, and after the first `start` its origin
 * alone. Pure, so it is tested without a browser.
 */

/** `value` as an exact http(s) origin (`https://host[:port]`, no wildcard, no path), or `""`. */
function asOrigin(value: unknown): string {
  if (typeof value !== "string") return "";
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" && url.protocol !== "http:") return "";
    // A URL parser accepts `*` in a host, which a CSP source would read as a wildcard.
    if (!/^(\[[0-9a-f:.]+\]|[a-z0-9_.-]+)$/.test(url.hostname)) return "";
    return value === url.origin || value === `${url.origin}/` ? url.origin : "";
  } catch {
    return "";
  }
}

/** The valid origins of `list`, normalized, each once. */
export function exactOrigins(list: unknown): string[] {
  return [...new Set((Array.isArray(list) ? list : []).map(asOrigin).filter(Boolean))];
}

/**
 * Where `ready` goes: the parent's origin alone where the browser names it
 * (`location.ancestorOrigins[0]`, only when trusted), else each trusted origin (the browser
 * delivers it only to a parent at one of them). Unframed: nowhere.
 */
export function readyTargets(
  trusted: readonly string[],
  framed: boolean,
  ancestorOrigins: ArrayLike<string> | undefined,
): readonly string[] {
  if (!framed) return [];
  if (ancestorOrigins && ancestorOrigins.length > 0) {
    return trusted.includes(ancestorOrigins[0]) ? [ancestorOrigins[0]] : [];
  }
  return trusted;
}

/**
 * Whether the page accepts a message: from the parent window, at exactly a trusted origin, and,
 * once an editor is bound (its first `start`), from that origin alone.
 */
export function acceptsMessage(
  event: { source: unknown; origin: string },
  parent: unknown,
  trusted: readonly string[],
  bound: string | null,
): boolean {
  if (event.source !== parent || !trusted.includes(event.origin)) return false;
  return bound === null || event.origin === bound;
}

const URL_BASE = "https://edit.invalid";

/**
 * The `asset` answer's URL as the page may use it: an absolute http(s) URL, or a root-relative
 * path that stays on the page's origin (not `//host` nor `/\host`). Anything else is `null`.
 */
export function assetUrl(url: string | null): string | null {
  if (!url) return null;
  let parsed: URL;
  try {
    parsed = new URL(url, URL_BASE);
  } catch {
    return null;
  }
  if (url.startsWith("/")) return parsed.origin === URL_BASE ? url : null;
  return /^https?:\/\//i.test(url) ? url : null;
}
