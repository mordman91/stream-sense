import { getAuthUser } from "@/lib/getUser";
import { prisma } from "@/lib/prisma";
import { bulkAddToWatchlist } from "@/lib/titleUtils";
import { regeneratePlan } from "@/lib/optimizer";
import { getWatchProviders, isTmdbConfigured } from "@/lib/tmdb";

const TRAKT_BASE = "https://api.trakt.tv";

async function traktGet(path: string, accessToken: string) {
  const res = await fetch(`${TRAKT_BASE}${path}?limit=100`, {
    headers: {
      "Content-Type": "application/json",
      "trakt-api-version": "2",
      "trakt-api-key": process.env.TRAKT_CLIENT_ID!,
      Authorization: `Bearer ${accessToken}`,
    },
    next: { revalidate: 0 },
  });
  if (!res.ok) return [];
  return res.json();
}

export async function POST() {
  try {
    const user = await getAuthUser();
    if (!user) return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });

    if (!user.traktAccessToken) {
      return Response.json({ ok: false, error: "Not connected to Trakt. Connect via /connect." });
    }

    const expiry = user.traktTokenExpiry ? new Date(user.traktTokenExpiry) : null;
    if (expiry && expiry < new Date()) {
      return Response.json({ ok: false, error: "Trakt token expired. Please reconnect." });
    }

    const token = user.traktAccessToken;
    const tmdbAvailable = isTmdbConfigured();

    const [wlShows, wlMovies] = await Promise.all([
      traktGet("/sync/watchlist/shows", token),
      traktGet("/sync/watchlist/movies", token),
    ]);

    const items: Array<{
      name: string; type: "SHOW" | "MOVIE"; tmdbId: number | null;
      service: string | null; planTier: string; status: string; priority: string;
    }> = [];

    for (const item of wlShows) {
      const show = item.show;
      if (!show?.title) continue;
      const tmdbId: number | null = show.ids?.tmdb ?? null;
      let service = null;
      let planTier = "STANDARD";
      if (tmdbId && tmdbAvailable) {
        const p = await getWatchProviders(tmdbId, "tv");
        if (p) { service = p.service; planTier = p.planTier; }
      }
      items.push({ name: show.title, type: "SHOW", tmdbId, service, planTier, status: "COMPLETE", priority: "CAN_WAIT" });
    }

    for (const item of wlMovies) {
      const movie = item.movie;
      if (!movie?.title) continue;
      const tmdbId: number | null = movie.ids?.tmdb ?? null;
      let service = null;
      let planTier = "STANDARD";
      if (tmdbId && tmdbAvailable) {
        const p = await getWatchProviders(tmdbId, "movie");
        if (p) { service = p.service; planTier = p.planTier; }
      }
      items.push({ name: movie.title, type: "MOVIE", tmdbId, service, planTier, status: "COMPLETE", priority: "CAN_WAIT" });
    }

    if (items.length === 0) {
      return Response.json({ ok: true, imported: 0, message: "No items found in Trakt watchlist." });
    }

    const result = await bulkAddToWatchlist(user.id, items);
    await regeneratePlan(user.id);

    return Response.json({ ok: true, imported: result.added, skipped: result.skipped });
  } catch (err: any) {
    console.error("trakt sync error:", err);
    return Response.json({ ok: false, error: err.message ?? "Sync failed" }, { status: 500 });
  }
}

export const GET = POST;
