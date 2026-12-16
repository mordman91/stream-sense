export type TraktItem = {
  name: string;
  year: string;
  type: "SHOW" | "MOVIE";
  tmdbId: number | null;
  traktId: number | null;
  network: string | null;
  service: string | null;
  planTier: "STANDARD" | "STANDARD_ADS";
  status: "AIRING" | "UPCOMING" | "COMPLETE";
  priority: "CAN_WAIT";
  source: "trakt";
};

/** Map Trakt show status → StreamSense title status */
export function traktStatusToTitleStatus(traktStatus: string | null | undefined): "AIRING" | "UPCOMING" | "COMPLETE" {
  if (!traktStatus) return "COMPLETE";
  const s = traktStatus.toLowerCase();
  if (s === "returning series" || s === "in production" || s === "continuing") return "AIRING";
  if (s === "planned" || s === "upcoming") return "UPCOMING";
  return "COMPLETE"; // ended, canceled, pilot
}

/** Map Trakt/TVDB network names → StreamSense service keys */
export function networkToService(network: string | null | undefined): {
  service: string;
  planTier: "STANDARD" | "STANDARD_ADS";
} | null {
  if (!network) return null;
  const n = network.toLowerCase().trim();

  if (n === "netflix") return { service: "NETFLIX", planTier: "STANDARD" };
  if (n.includes("hbo") || n === "max" || n === "hbo max") return { service: "MAX", planTier: "STANDARD" };
  if (n === "hulu") return { service: "HULU", planTier: "STANDARD" };
  if (n.includes("amazon") || n.includes("prime video")) return { service: "PRIME", planTier: "STANDARD" };
  if (n.includes("disney")) return { service: "DISNEY", planTier: "STANDARD" };
  if (n.includes("apple tv")) return { service: "APPLETV", planTier: "STANDARD" };
  if (n.includes("peacock")) return { service: "PEACOCK", planTier: "STANDARD_ADS" };
  if (n.includes("paramount")) return { service: "PARAMOUNT", planTier: "STANDARD_ADS" };
  if (n.includes("showtime")) return { service: "PARAMOUNT", planTier: "STANDARD_ADS" }; // Showtime is now Paramount+
  if (n === "cbs") return { service: "PARAMOUNT", planTier: "STANDARD_ADS" };

  return null;
}

async function getTraktHeaders(): Promise<{ headers: Record<string, string>; clientId: string }> {
  const credRes = await fetch("/api/connect/trakt/credentials");
  const creds = await credRes.json();

  if (!creds.connected) {
    throw new Error(
      creds.expired
        ? "Trakt token expired. Please reconnect."
        : "Not connected to Trakt. Use the Connect button to sign in."
    );
  }

  return {
    clientId: creds.clientId,
    headers: {
      "Content-Type": "application/json",
      "trakt-api-version": "2",
      "trakt-api-key": creds.clientId,
      Authorization: `Bearer ${creds.accessToken}`,
    },
  };
}

/**
 * Fetch the signed-in user's Trakt watchlist entirely from the browser,
 * bypassing Cloudflare's server-IP / TLS-fingerprint bot detection.
 * Uses extended=full on shows to get network data for service mapping.
 */
export async function fetchTraktWatchlistFromBrowser(): Promise<TraktItem[]> {
  const { headers } = await getTraktHeaders();

  const [showsRes, moviesRes] = await Promise.all([
    fetch("https://api.trakt.tv/sync/watchlist/shows?limit=100&extended=full", { headers }),
    fetch("https://api.trakt.tv/sync/watchlist/movies?limit=100", { headers }),
  ]);

  if (!showsRes.ok) {
    const text = await showsRes.text().catch(() => "");
    throw new Error(`Trakt shows error ${showsRes.status}: ${text.slice(0, 200)}`);
  }
  if (!moviesRes.ok) {
    const text = await moviesRes.text().catch(() => "");
    throw new Error(`Trakt movies error ${moviesRes.status}: ${text.slice(0, 200)}`);
  }

  const [shows, movies]: [any[], any[]] = await Promise.all([
    showsRes.json(),
    moviesRes.json(),
  ]);

  const items: TraktItem[] = [];

  for (const item of shows) {
    const s = item.show;
    if (!s?.title) continue;
    const network: string | null = s.network ?? null;
    const mapped = networkToService(network);
    items.push({
      name: s.title,
      year: String(s.year ?? ""),
      type: "SHOW",
      tmdbId: s.ids?.tmdb ?? null,
      traktId: s.ids?.trakt ?? null,
      network,
      service: mapped?.service ?? null,
      planTier: mapped?.planTier ?? "STANDARD",
      status: traktStatusToTitleStatus(s.status),
      priority: "CAN_WAIT",
      source: "trakt",
    });
  }

  for (const item of movies) {
    const m = item.movie;
    if (!m?.title) continue;
    items.push({
      name: m.title,
      year: String(m.year ?? ""),
      type: "MOVIE",
      tmdbId: m.ids?.tmdb ?? null,
      traktId: m.ids?.trakt ?? null,
      network: null,
      service: null,
      planTier: "STANDARD",
      status: "COMPLETE",
      priority: "CAN_WAIT",
      source: "trakt",
    });
  }

  return items;
}

/** Re-fetch existing watchlist with network + status data for enriching titles already in DB */
export async function fetchTraktNetworkEnrichments(): Promise<
  Array<{ name: string; year: string; service: string | null; planTier: string; status: string }>
> {
  const { headers } = await getTraktHeaders();

  const showsRes = await fetch(
    "https://api.trakt.tv/sync/watchlist/shows?limit=100&extended=full",
    { headers }
  );
  if (!showsRes.ok) return [];

  const shows: any[] = await showsRes.json();
  const enrichments: Array<{ name: string; year: string; service: string | null; planTier: string; status: string }> = [];

  for (const item of shows) {
    const s = item.show;
    if (!s?.title) continue;
    const mapped = networkToService(s.network);
    const status = traktStatusToTitleStatus(s.status);
    // Include if we have a service mapping OR a non-COMPLETE status (so we can fix airing state)
    if (!mapped && status === "COMPLETE") continue;
    enrichments.push({
      name: s.title,
      year: String(s.year ?? ""),
      service: mapped?.service ?? null,
      planTier: mapped?.planTier ?? "STANDARD",
      status,
    });
  }

  return enrichments;
}
