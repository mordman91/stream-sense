import { searchTitles, getWatchProviders, isTmdbConfigured } from "@/lib/tmdb";

export async function GET(req: Request) {
  const q = new URL(req.url).searchParams.get("q")?.trim();

  if (!isTmdbConfigured()) {
    return Response.json(
      { error: "TMDB_API_KEY not configured. Get a free key at themoviedb.org/settings/api", configured: false },
      { status: 503 },
    );
  }

  if (!q) return Response.json([]);

  const results = await searchTitles(q);

  // Enrich with watch provider info in parallel (batch of 6 to stay within rate limits)
  const enriched = await Promise.all(
    results.map(async (r) => {
      const type = r.type === "MOVIE" ? "movie" : "tv";
      const provider = await getWatchProviders(r.tmdbId, type);
      return { ...r, provider };
    }),
  );

  return Response.json(enriched);
}
