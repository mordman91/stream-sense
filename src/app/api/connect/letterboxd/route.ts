import { searchTitles, getWatchProviders, isTmdbConfigured } from "@/lib/tmdb";

function parseLetterboxdRSS(xml: string): { title: string; year: string; tmdbId: number | null }[] {
  const items: { title: string; year: string; tmdbId: number | null }[] = [];
  const itemRe = /<item>([\s\S]*?)<\/item>/g;
  let match;

  while ((match = itemRe.exec(xml)) !== null) {
    const body = match[1];

    const ftMatch =
      body.match(/<letterboxd:filmTitle><!\[CDATA\[(.*?)\]\]><\/letterboxd:filmTitle>/) ??
      body.match(/<letterboxd:filmTitle>(.*?)<\/letterboxd:filmTitle>/);
    const yearMatch = body.match(/<letterboxd:filmYear>(\d{4})<\/letterboxd:filmYear>/);
    // Letterboxd embeds TMDB IDs in diary/watchlist RSS
    const tmdbMatch =
      body.match(/<tmdb:movieId>(\d+)<\/tmdb:movieId>/) ??
      body.match(/<tmdb:seriesId>(\d+)<\/tmdb:seriesId>/);

    const title = ftMatch?.[1]?.trim();
    if (title) {
      items.push({
        title,
        year: yearMatch?.[1] ?? "",
        tmdbId: tmdbMatch ? parseInt(tmdbMatch[1], 10) : null,
      });
    }
  }

  return items.slice(0, 40);
}

export async function POST(req: Request) {
  try {
    const { username, source } = await req.json();
    if (!username?.trim()) {
      return Response.json({ error: "Username is required" }, { status: 400 });
    }

    const user = username.trim().toLowerCase();
    // source: "watchlist" (default) or "diary" (recently watched)
    const rssPath = source === "diary" ? `/${user}/rss/` : `/${user}/watchlist/rss/`;
    const rssUrl = `https://letterboxd.com${rssPath}`;

    const rssRes = await fetch(rssUrl, {
      headers: { "User-Agent": "StreamSense/1.0 (streamsense.app)" },
      next: { revalidate: 300 },
    });

    if (!rssRes.ok) {
      if (rssRes.status === 404) {
        throw new Error(`Letterboxd user "${username}" not found, or their list is private.`);
      }
      throw new Error(`Letterboxd returned ${rssRes.status}. The list may be private.`);
    }

    const xml = await rssRes.text();
    const films = parseLetterboxdRSS(xml);

    if (films.length === 0) {
      return Response.json({ items: [], count: 0, tmdbEnriched: false });
    }

    const tmdbAvailable = isTmdbConfigured();

    const items = await Promise.all(
      films.map(async ({ title, year, tmdbId: embeddedId }) => {
        let service: string | null = null;
        let planTier = "STANDARD";
        let tmdbId: number | null = embeddedId;

        if (tmdbAvailable) {
          if (!tmdbId) {
            // No TMDB ID in RSS — do a title search
            const q = year ? `${title} ${year}` : title;
            const results = await searchTitles(q);
            const match =
              results.find((r) => r.type === "MOVIE" && (!year || r.year === year)) ??
              results[0];
            if (match) tmdbId = match.tmdbId;
          }

          if (tmdbId) {
            const provider = await getWatchProviders(tmdbId, "movie");
            if (provider) {
              service = provider.service;
              planTier = provider.planTier;
            }
          }
        }

        return {
          name: title,
          year,
          type: "MOVIE" as const,
          tmdbId,
          service,
          planTier,
          status: "COMPLETE" as const,
          priority: "CAN_WAIT" as const,
          source: "letterboxd",
        };
      }),
    );

    return Response.json({
      items,
      count: items.length,
      tmdbEnriched: tmdbAvailable,
    });
  } catch (err: any) {
    return Response.json({ error: err.message ?? "Import failed" }, { status: 400 });
  }
}
