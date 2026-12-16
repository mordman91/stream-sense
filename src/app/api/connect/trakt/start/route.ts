import { NextResponse } from "next/server";
import crypto from "crypto";

function base64url(buf: Buffer): string {
  return buf.toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=/g, "");
}

function generateCodeVerifier(): string {
  // 32 random bytes → 43-char base64url string (within PKCE 43-128 char requirement)
  return base64url(crypto.randomBytes(32));
}

function generateCodeChallenge(verifier: string): string {
  return base64url(crypto.createHash("sha256").update(verifier).digest());
}

export async function GET(req: Request) {
  const url = new URL(req.url);
  const returnTo = url.searchParams.get("returnTo") ?? "/onboarding?source=trakt";

  const clientId = process.env.TRAKT_CLIENT_ID!;
  const redirect = process.env.TRAKT_REDIRECT_URI!;

  const state = crypto.randomUUID();
  const codeVerifier = generateCodeVerifier();
  const codeChallenge = generateCodeChallenge(codeVerifier);

  const authUrl =
    `https://trakt.tv/oauth/authorize?response_type=code` +
    `&client_id=${clientId}` +
    `&redirect_uri=${encodeURIComponent(redirect)}` +
    `&state=${state}` +
    `&code_challenge=${codeChallenge}` +
    `&code_challenge_method=S256`;

  const response = NextResponse.redirect(authUrl);
  response.cookies.set("trakt_state", state, { httpOnly: true, sameSite: "lax", maxAge: 600, path: "/" });
  response.cookies.set("trakt_verifier", codeVerifier, { httpOnly: true, sameSite: "lax", maxAge: 600, path: "/" });
  response.cookies.set("trakt_return_to", returnTo, { httpOnly: true, sameSite: "lax", maxAge: 600, path: "/" });
  return response;
}
