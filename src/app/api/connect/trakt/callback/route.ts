import { NextResponse } from "next/server";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");

  const cookieHeader = req.headers.get("cookie") ?? "";
  const cookieState   = /trakt_state=([^;]+)/.exec(cookieHeader)?.[1];
  const codeVerifier  = /trakt_verifier=([^;]+)/.exec(cookieHeader)?.[1];
  const rawReturnTo   = /trakt_return_to=([^;]+)/.exec(cookieHeader)?.[1];
  const returnTo      = rawReturnTo ? decodeURIComponent(rawReturnTo) : "/onboarding?source=trakt";

  function errorRedirect(errorCode: string) {
    const sep = returnTo.includes("?") ? "&" : "?";
    const response = NextResponse.redirect(new URL(`${returnTo}${sep}trakt_error=${errorCode}`, url.origin));
    clearCookies(response);
    return response;
  }

  function clearCookies(r: NextResponse) {
    r.cookies.set("trakt_state",    "", { maxAge: 0, path: "/" });
    r.cookies.set("trakt_verifier", "", { maxAge: 0, path: "/" });
    r.cookies.set("trakt_return_to","", { maxAge: 0, path: "/" });
  }

  if (!code || !state || state !== cookieState || !codeVerifier) {
    console.error("Trakt callback: bad state or missing verifier", { code: !!code, state, cookieState, hasVerifier: !!codeVerifier });
    return errorRedirect("bad_state");
  }

  // Hand off to a client-side page so the token exchange runs from the browser,
  // bypassing Cloudflare's server-IP / TLS-fingerprint bot detection on api.trakt.tv.
  const exchangeUrl = new URL("/trakt-exchange", url.origin);
  exchangeUrl.searchParams.set("code", code);
  exchangeUrl.searchParams.set("verifier", codeVerifier);
  exchangeUrl.searchParams.set("returnTo", returnTo);

  const response = NextResponse.redirect(exchangeUrl);
  clearCookies(response);
  return response;
}
