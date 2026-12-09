import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { NEXT_PARAM, safeNextPath } from "@/utils/redirect";

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({
    request,
  });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value),
          );
          supabaseResponse = NextResponse.next({
            request,
          });
          cookiesToSet.forEach(({ name, value }) =>
            supabaseResponse.cookies.set(name, value),
          );
        },
      },
    },
  );

  // IMPORTANT: Avoid writing any logic between createServerClient and
  // supabase.auth.getClaims(). A simple mistake could make it very hard to debug
  // issues with users being randomly logged out.

  // getClaims and not getUser: the access token is verified against the signing
  // keys of the project, cached, so no request leaves the server on every page.
  // An expired session is still refreshed, and its cookies set on the response.
  const { data } = await supabase.auth.getClaims();
  const user = data?.claims;

  if (
    !user &&
    !request.nextUrl.pathname.startsWith("/login") &&
    !request.nextUrl.pathname.startsWith("/auth")
  ) {
    // no user: redirect to the login page, which brings back to the requested
    // page after the sign-in (e.g. a command opened from a shared link)
    const url = request.nextUrl.clone();
    const requested = `${request.nextUrl.pathname}${request.nextUrl.search}`;
    url.pathname = "/login";
    url.search = "";
    if (request.nextUrl.pathname !== "/")
      url.searchParams.set(NEXT_PARAM, requested);
    return NextResponse.redirect(url);
  } else if (
    user &&
    (request.nextUrl.pathname === "/" ||
      request.nextUrl.pathname.startsWith("/login"))
  ) {
    // user on the root path or on the login page when already logged: redirect
    // to the page requested before the login, or to the dashboard
    const next = safeNextPath(request.nextUrl.searchParams.get(NEXT_PARAM));
    return NextResponse.redirect(new URL(next, request.nextUrl.origin));
  }

  // IMPORTANT: You *must* return the supabaseResponse object as it is. If you're
  // creating a new response object with NextResponse.next() make sure to:
  // 1. Pass the request in it, like so:
  //    const myNewResponse = NextResponse.next({ request })
  // 2. Copy over the cookies, like so:
  //    myNewResponse.cookies.setAll(supabaseResponse.cookies.getAll())
  // 3. Change the myNewResponse object to fit your needs, but avoid changing
  //    the cookies!
  // 4. Finally:
  //    return myNewResponse
  // If this is not done, you may be causing the browser and server to go out
  // of sync and terminate the user's session prematurely!

  return supabaseResponse;
}
