import { prisma } from "@/lib/prisma";
import { getWatchProviders, isTmdbConfigured } from "@/lib/tmdb";

const TRAKT_BASE = "https://api.trakt.tv";

async function traktFetch(path: string, accessToken?: string): Promise<any[]> {
  const clientId = process.env.TRAKT_CLIENT_ID;
  if (!clientId) throw new Error("TRAKT_CLIENT_ID not configured.");

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    "trakt-api-version": "2",
    "trakt-api-key": clientId,
  };
  if (accessToken) {
    headers["Authorization"] = `Bearer ${accessToken}`;
  }

  const res = await fetch(`${TRAKT_BASE}${path}?limit=50`, {
    headers,
    next: { revalidate: 0 },
  });

  if (!res.ok) {
    if (res.status === 401 || res.status === 403) {
      if (!accessToken) {
        throw new Error(
          "Trakt returned 403. This usually means the Trakt app credentials are expired or revoked. " +
          "Go to trakt.tv/oauth/applications to verify your app is still active."
        );
      }
      throw new Error("Trakt access token is invalid or expired. Please reconnect Trakt.");
    }
    if (res.status === 404) throw new Error("Trakt user not found.");
    throw new Error(`Trakt API error: ${res.status}`);
  }

  return res.json();
}

async function enrichItems(
  raw: any[],
  mediaType: "tv" | "movie",
  itemKey: "show" | "movie"
) {
  const tmdbAvailable = isTmdbConfigured();
  return Promise.all(
    raw.map(async (item: any) => {
      const media = item[itemKey];
      if (!media?.title) return null;
      const tmdbId: number | null = media.ids?.tmdb ?? null;
      let provider = null;
      if (tmdbId && tmdbAvailable) {
        provider = await getWatchProviders(tmdbId, mediaType);
      }
      return {
        name: media.title,
        year: String(media.year ?? ""),
        type: itemKey === "show" ? ("SHOW" as const) : ("MOVIE" as const),
        tmdbId,
        service: provider?.service ?? null,
        planTier: provider?.planTier ?? "STANDARD",
        status: "COMPLETE" as const,
        priority: "CAN_WAIT" as const,
        source: "trakt",
      };
    })
  ).then((items) => items.filter(Boolean));
}

// GET — use stored OAuth token (no username needed)
export async function GET() {
  try {
    const user = await prisma.user.findUnique({
      where: { email: "demo@streamsense.local" },
      select: { traktAccessToken: true, traktTokenExpiry: true },
    });

    if (!user?.traktAccessToken) {
      return Response.json(
        { error: "Not connected to Trakt. Use the Connect Trakt button to sign in." },
        { status: 401 }
      );
    }

    const expiry = user.traktTokenExpiry ? new Date(user.traktTokenExpiry) : null;
    if (expiry && expiry < new Date()) {
      return Response.json(
        { error: "Trakt token expired. Please reconnect." },
        { status: 401 }
      );
    }

    const token = user.traktAccessToken;
    const [shows, movies] = await Promise.all([
      traktFetch("/sync/watchlist/shows", token),
      traktFetch("/sync/watchlist/movies", token),
    ]);

    const [showItems, movieItems] = await Promise.all([
      enrichItems(shows, "tv", "show"),
      enrichItems(movies, "movie", "movie"),
    ]);

    const all = [...showItems, ...movieItems].filter((i) => i?.name);
    return Response.json({ items: all, count: all.length, tmdbEnriched: isTmdbConfigured() });
  } catch (err: any) {
    return Response.json({ error: err.message ?? "Import failed" }, { status: 400 });
  }
}

// POST { username } — public username-based lookup (requires valid client ID)
export async function POST(req: Request) {
  try {
    const { username } = await req.json();
    if (!username?.trim()) {
      return Response.json({ error: "Username is required" }, { status: 400 });
    }

    const slug = username.trim().toLowerCase();

    const [shows, movies] = await Promise.all([
      traktFetch(`/users/${slug}/watchlist/shows`),
      traktFetch(`/users/${slug}/watchlist/movies`),
    ]);

    const [showItems, movieItems] = await Promise.all([
      enrichItems(shows, "tv", "show"),
      enrichItems(movies, "movie", "movie"),
    ]);

    const all = [...showItems, ...movieItems].filter((i) => i?.name);
    return Response.json({ items: all, count: all.length, tmdbEnriched: isTmdbConfigured() });
  } catch (err: any) {
    return Response.json({ error: err.message ?? "Import failed" }, { status: 400 });
  }
}
