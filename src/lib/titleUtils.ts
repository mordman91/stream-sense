import { prisma } from "./prisma";
import { getWatchProviders, getTvDetails, deriveTitleStatus } from "./tmdb";

export function makeSlug(name: string, suffix?: string): string {
  const base = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return suffix ? `${base}-${suffix}` : base;
}

export interface TitleInput {
  name: string;
  type: "SHOW" | "MOVIE";
  tmdbId?: number | null;
  service?: string | null;
  planTier?: string;
  status?: string;
  bingeReadyDate?: string | null;
  premiereDate?: string | null;
  description?: string;
  genres?: string;
  season?: number | null;
}

/** Upsert a title by slug, optionally enriching with TMDB watch-provider data. */
export async function upsertTitle(input: TitleInput): Promise<string> {
  let { service, planTier, status, bingeReadyDate, description } = input;

  // Enrich with TMDB if we have a tmdbId but no service
  if (input.tmdbId && !service) {
    const type = input.type === "MOVIE" ? "movie" : "tv";
    const provider = await getWatchProviders(input.tmdbId, type);
    if (provider) {
      service = provider.service;
      planTier = provider.planTier;
    }

    if (input.type === "SHOW" && !status) {
      const details = await getTvDetails(input.tmdbId);
      if (details) {
        status = deriveTitleStatus(details.status);
        description = description || details.overview;
      }
    }
  }

  const slug = makeSlug(
    input.name,
    input.season ? `s${input.season}` : undefined,
  );

  // If slug already exists, return its id
  const existing = await prisma.title.findUnique({ where: { slug } });
  if (existing) return existing.id;

  const title = await prisma.title.create({
    data: {
      slug,
      name: input.name,
      type: input.type,
      service: service ?? "UNKNOWN",
      planTier: planTier ?? "STANDARD",
      status: status ?? "COMPLETE",
      description: description ?? null,
      genres: input.genres ?? null,
      bingeReadyDate: bingeReadyDate ?? null,
      premiereDate: input.premiereDate ?? null,
      season: input.season ?? null,
    },
  });

  return title.id;
}

/** Bulk-add items to a user's watchlist, creating titles as needed. */
export async function bulkAddToWatchlist(
  userId: string,
  items: Array<TitleInput & { priority: string }>,
): Promise<{ added: number; skipped: number }> {
  let added = 0;
  let skipped = 0;

  for (const item of items) {
    try {
      const titleId = await upsertTitle(item);
      await prisma.watchlistItem.upsert({
        where: { userId_titleId: { userId, titleId } },
        create: { userId, titleId, priority: item.priority },
        update: { priority: item.priority },
      });
      added++;
    } catch {
      skipped++;
    }
  }

  return { added, skipped };
}
