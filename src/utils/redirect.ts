/** Query parameter of the login page with the page to open after the sign-in */
export const NEXT_PARAM = "next";

/** Where a signed in user lands when no page was requested */
export const DEFAULT_PATH = "/dashboard";

// only used to resolve the path, it never ends up in the result
const BASE = "http://localhost";

/**
 * Page to open after the sign-in: the requested one when it is a path of this
 * app, the dashboard otherwise. The value comes from the query string, so
 * anything that could leave the app (`//host`, `/\host`, `https://host`...)
 * is discarded to avoid an open redirect.
 */
export function safeNextPath(value: string | null | undefined): string {
  if (!value?.startsWith("/")) return DEFAULT_PATH;

  let url: URL;
  try {
    url = new URL(value, BASE);
  } catch {
    return DEFAULT_PATH;
  }

  // the parser resolves the tricks of the browsers: backslashes, tabs, `/./`
  if (url.origin !== BASE || url.pathname.startsWith("//")) return DEFAULT_PATH;

  // pages for who is not signed in: going back there makes no sense
  if (
    url.pathname === "/" ||
    url.pathname.startsWith("/login") ||
    url.pathname.startsWith("/auth")
  )
    return DEFAULT_PATH;

  return `${url.pathname}${url.search}${url.hash}`;
}
