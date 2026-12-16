import { getAuthUser } from "@/lib/getUser";

export async function GET() {
  const user = await getAuthUser();

  if (!user) return Response.json({ connected: false, unauthenticated: true });
  if (!user.traktAccessToken) return Response.json({ connected: false });

  const expiry = user.traktTokenExpiry ? new Date(user.traktTokenExpiry) : null;
  if (expiry && expiry < new Date()) {
    return Response.json({ connected: false, expired: true });
  }

  return Response.json({
    connected: true,
    accessToken: user.traktAccessToken,
    clientId: process.env.TRAKT_CLIENT_ID,
  });
}
