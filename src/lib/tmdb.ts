const TMDB_BASE = "https://api.themoviedb.org/3";

// TMDB subscription provider IDs → StreamSense service keys (US region)
const PROVIDER_MAP: Record<number, { service: string; planTier: string }> = {
  8: { service: "NETFLIX", planTier: "STANDARD" },
  9: { service: "PRIME", planTier: "STANDARD" },
  10: { service: "PRIME", planTier: "STANDARD" },
  337: { service: "DISNEY", planTier: "STANDARD" },
  15: { service: "HULU", planTier: "STANDARD" },
  384: { service: "MAX", planTier: "STANDARD" },
  350: { service: "APPLETV", planTier: "STANDARD" },
  386: { service: "PEACOCK", planTier: "STANDARD_ADS" },
  387: { service: "PEACOCK", planTier: "STANDARD" },
  531: { service: "PARAMOUNT", planTier: "STANDARD_ADS" },
  1770: { service: "PARAMOUNT", planTier: "PREMIUM" },
};

function getKey(): string | null {
  const k = process.env.TMDB_API_KEY ?? "";
  return k && k !== "xxx" ? k : null;
}

export function isTmdbConfigured(): boolean {
  return !!getKey();
}

async function tmdbGet(path: string, params: Record<string, string> = {}): Promise<any | null> {
  const key = getKey();
  if (!key) return null;

  const url = new URL(`${TMDB_BASE}${path}`);
  url.searchParams.set("api_key", key);
  url.searchParams.set("language", "en-US");
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);

  try {
    const res = await fetch(url.toString(), { next: { revalidate: 3600 } });
    if (!res.ok) return null;
    return res.json();
  } catch {
    return null;
  }
}

export interface TmdbResult {
  tmdbId: number;
  name: string;
  year: string;
  type: "SHOW" | "MOVIE";
  overview: string;
  posterPath: string | null;
}

export async function searchTitles(query: string): Promise<TmdbResult[]> {
  const data = await tmdbGet("/search/multi", { query, page: "1", include_adult: "false" });
  if (!data?.results) return [];

  return data.results
    .filter((r: any) => r.media_type === "tv" || r.media_type === "movie")
    .slice(0, 12)
    .map((r: any) => ({
      tmdbId: r.id,
      name: r.name ?? r.title ?? "",
      year: (r.first_air_date ?? r.release_date ?? "").slice(0, 4),
      type: r.media_type === "movie" ? "MOVIE" : "SHOW",
      overview: r.overview ?? "",
      posterPath: r.poster_path ?? null,
    }));
}

export interface WatchProvider {
  service: string;
  planTier: string;
  providerName: string;
}

export async function getWatchProviders(
  tmdbId: number,
  type: "tv" | "movie",
): Promise<WatchProvider | null> {
  const data = await tmdbGet(`/${type}/${tmdbId}/watch/providers`);
  const us = data?.results?.US;
  if (!us) return null;

  for (const p of us.flatrate ?? []) {
    const mapped = PROVIDER_MAP[p.provider_id as number];
    if (mapped) return { ...mapped, providerName: p.provider_name };
  }
  return null;
}

export interface TvDetails {
  name: string;
  status: string; // "Ended" | "Returning Series" | "In Production" | ...
  numberOfSeasons: number;
  lastAirDate: string | null;
  nextEpisodeToAir: { air_date: string } | null;
  overview: string;
}

export async function getTvDetails(tmdbId: number): Promise<TvDetails | null> {
  const data = await tmdbGet(`/tv/${tmdbId}`);
  if (!data) return null;
  return {
    name: data.name,
    status: data.status,
    numberOfSeasons: data.number_of_seasons,
    lastAirDate: data.last_air_date ?? null,
    nextEpisodeToAir: data.next_episode_to_air ?? null,
    overview: data.overview ?? "",
  };
}

export async function getSeasonFinaleDate(tmdbId: number, season: number): Promise<string | null> {
  const data = await tmdbGet(`/tv/${tmdbId}/season/${season}`);
  if (!data?.episodes?.length) return null;
  const last = data.episodes[data.episodes.length - 1];
  return last?.air_date ?? null;
}

// Derive a StreamSense title status from TMDB tv status string
export function deriveTitleStatus(tmdbStatus: string): string {
  if (tmdbStatus === "Ended" || tmdbStatus === "Canceled") return "COMPLETE";
  if (tmdbStatus === "In Production" || tmdbStatus === "Planned") return "UPCOMING";
  return "AIRING"; // "Returning Series" etc.
}
