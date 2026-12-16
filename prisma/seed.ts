import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  // Wipe everything
  await prisma.savingsSummary.deleteMany();
  await prisma.rotationMonth.deleteMany();
  await prisma.watchlistItem.deleteMany();
  await prisma.subscription.deleteMany();
  await prisma.user.deleteMany();
  await prisma.title.deleteMany();

  // ── Titles catalog ──────────────────────────────────────────────────
  const titles = [
    {
      slug: "dexter-resurrection-s2",
      name: "Dexter: Resurrection",
      type: "SHOW",
      posterColor: "#8B1A1A",
      description:
        "Dexter Morgan is back — a new city, new victims, same code. Season 2 picks up six months later.",
      genres: "Drama,Thriller,Crime",
      service: "PARAMOUNT",
      planTier: "PREMIUM",
      planTierNote: "Requires Paramount+ Premium — Essential plan does not include this title.",
      status: "AIRING",
      cadence: "WEEKLY",
      season: 2,
      premiereDate: "2026-10-30",
      bingeReadyDate: "2027-01-08",
    },
    {
      slug: "stranger-things-s5",
      name: "Stranger Things",
      type: "SHOW",
      posterColor: "#1A1A4E",
      description:
        "The final season. Hawkins faces its last stand against the Upside Down in an epic conclusion.",
      genres: "Sci-Fi,Drama,Horror",
      service: "NETFLIX",
      planTier: "STANDARD",
      status: "COMPLETE",
      cadence: "BINGE_DROP",
      season: 5,
      bingeReadyDate: "2026-11-15",
    },
    {
      slug: "the-white-lotus-s3",
      name: "The White Lotus",
      type: "SHOW",
      posterColor: "#2D5A27",
      description:
        "Season 3 moves to a lavish Thai resort. New guests, new secrets, same devastating wit.",
      genres: "Drama,Comedy,Mystery",
      service: "MAX",
      planTier: "STANDARD",
      status: "COMPLETE",
      cadence: "BINGE_DROP",
      season: 3,
      bingeReadyDate: "2026-12-20",
    },
    {
      slug: "severance-s3",
      name: "Severance",
      type: "SHOW",
      posterColor: "#0D1B2A",
      description:
        "Lumon employees face the full consequences of their severed lives in the most unsettling season yet.",
      genres: "Sci-Fi,Drama,Thriller",
      service: "APPLETV",
      planTier: "STANDARD",
      status: "UPCOMING",
      cadence: "BINGE_DROP",
      season: 3,
      premiereDate: "2027-01-24",
      bingeReadyDate: "2027-01-24",
    },
    {
      slug: "the-bear-s4",
      name: "The Bear",
      type: "SHOW",
      posterColor: "#3D2B1F",
      description:
        "Carmy and Sydney push The Bear to the next level — but at what cost? Season 4 raises the stakes.",
      genres: "Drama,Comedy",
      service: "HULU",
      planTier: "STANDARD",
      status: "UPCOMING",
      cadence: "BINGE_DROP",
      season: 4,
      premiereDate: "2027-03-12",
      bingeReadyDate: "2027-03-12",
    },
    {
      slug: "andor-s2",
      name: "Andor",
      type: "SHOW",
      posterColor: "#1B2838",
      description:
        "Cassian Andor's rebellion reaches its climax. The prequel to Rogue One completes its arc.",
      genres: "Sci-Fi,Action,Drama",
      service: "DISNEY",
      planTier: "STANDARD",
      status: "UPCOMING",
      cadence: "BINGE_DROP",
      season: 2,
      premiereDate: "2027-03-26",
      bingeReadyDate: "2027-03-26",
    },
    {
      slug: "abbott-elementary-s5",
      name: "Abbott Elementary",
      type: "SHOW",
      posterColor: "#1A3A2A",
      description: "Janine, Gregory, and the Abbott crew navigate another year in Philly public schools.",
      genres: "Comedy",
      service: "HULU",
      planTier: "STANDARD",
      status: "AIRING",
      cadence: "WEEKLY",
      season: 5,
      premiereDate: "2026-09-25",
      bingeReadyDate: "2027-05-01",
    },
    {
      slug: "fallout-s2",
      name: "Fallout",
      type: "SHOW",
      posterColor: "#3D2E0A",
      description:
        "Lucy MacLean descends deeper into the wasteland. Season 2 expands the world above and below ground.",
      genres: "Sci-Fi,Action,Drama",
      service: "PRIME",
      planTier: "STANDARD",
      status: "UPCOMING",
      cadence: "BINGE_DROP",
      season: 2,
      premiereDate: "2027-05-15",
      bingeReadyDate: "2027-05-15",
    },
    {
      slug: "the-boys-s5",
      name: "The Boys",
      type: "SHOW",
      posterColor: "#1A0A0A",
      description:
        "The final season. The Boys make their last stand against Homelander and Vought. No one walks away clean.",
      genres: "Action,Drama,Satire",
      service: "PRIME",
      planTier: "STANDARD",
      status: "UPCOMING",
      cadence: "WEEKLY",
      season: 5,
      premiereDate: "2027-06-01",
    },
    {
      slug: "yellowstone-s6",
      name: "Yellowstone",
      type: "SHOW",
      posterColor: "#2A1A0A",
      description:
        "The Dutton family's fight for the Yellowstone ranch continues in the final chapter.",
      genres: "Drama,Western",
      service: "PARAMOUNT",
      planTier: "PREMIUM",
      status: "COMPLETE",
      cadence: "BINGE_DROP",
      season: 6,
      bingeReadyDate: "2026-10-01",
    },
  ];

  for (const t of titles) {
    await prisma.title.create({ data: t });
  }

  // ── Demo user ────────────────────────────────────────────────────────
  const user = await prisma.user.create({
    data: {
      email: "demo@streamsense.local",
      name: "Alex",
      monthlyBudget: 5000,
      maxServices: 2,
      adFreeOnly: false,
    },
  });

  // ── Current subscriptions ────────────────────────────────────────────
  // Alex currently pays for Netflix + Hulu (No Ads) + Paramount+ Premium = $47.47/mo
  await prisma.subscription.createMany({
    data: [
      {
        userId: user.id,
        service: "NETFLIX",
        planTier: "STANDARD",
        monthlyPrice: 1549,
        renewalDate: "2026-12-15",
        status: "ACTIVE",
      },
      {
        userId: user.id,
        service: "HULU",
        planTier: "STANDARD",
        monthlyPrice: 1799,
        renewalDate: "2027-01-01",
        status: "ACTIVE",
      },
      {
        userId: user.id,
        service: "PARAMOUNT",
        planTier: "PREMIUM",
        monthlyPrice: 1399,
        renewalDate: "2026-12-20",
        status: "ACTIVE",
      },
    ],
  });

  // ── Watchlist ────────────────────────────────────────────────────────
  const titleMap = await prisma.title.findMany();
  const bySlug = Object.fromEntries(titleMap.map((t) => [t.slug, t]));

  const watchlistItems = [
    { slug: "dexter-resurrection-s2", priority: "MUST_NOW" },
    { slug: "stranger-things-s5", priority: "MUST_NOW" },
    { slug: "the-white-lotus-s3", priority: "MUST_NOW" },
    { slug: "severance-s3", priority: "MUST_NOW" },
    { slug: "the-bear-s4", priority: "CAN_WAIT" },
    { slug: "andor-s2", priority: "CAN_WAIT" },
    { slug: "abbott-elementary-s5", priority: "CAN_WAIT" },
    { slug: "fallout-s2", priority: "SOMEDAY" },
  ];

  for (const item of watchlistItems) {
    const t = bySlug[item.slug];
    if (!t) continue;
    await prisma.watchlistItem.create({
      data: { userId: user.id, titleId: t.id, priority: item.priority },
    });
  }

  // ── Rotation plan (6 months) ─────────────────────────────────────────
  // Current spend: $47.47/mo (1549 + 1799 + 1399 = 4747 cents)
  const currentMonthlyCents = 4747;

  const months = [
    {
      yearMonth: 202612,
      servicesJson: JSON.stringify([
        { service: "NETFLIX", planTier: "STANDARD", priceCents: 1549, name: "Netflix" },
        { service: "PARAMOUNT", planTier: "PREMIUM", priceCents: 1399, name: "Paramount+" },
      ]),
      titlesJson: JSON.stringify([
        { slug: "stranger-things-s5", name: "Stranger Things S5", service: "NETFLIX", why: "Complete — binge now" },
        { slug: "dexter-resurrection-s2", name: "Dexter: Resurrection S2", service: "PARAMOUNT", why: "Still airing weekly — finale Jan 8" },
        { slug: "yellowstone-s6", name: "Yellowstone S6", service: "PARAMOUNT", why: "Complete — catch up" },
      ]),
      totalCents: 2948,
      actionJson: JSON.stringify({
        cancel: [{ service: "HULU", name: "Hulu", priceCents: 1799, reason: "Nothing on your watchlist needs Hulu yet. The Bear S4 doesn't drop until March." }],
        subscribe: [],
      }),
      savingsCents: currentMonthlyCents - 2948,
      note: "Cancel Hulu now. The Bear S4 doesn't arrive until March — no need to pay for it yet. Binge Stranger Things S5 on Netflix and watch Dexter as it airs.",
    },
    {
      yearMonth: 202701,
      servicesJson: JSON.stringify([
        { service: "PARAMOUNT", planTier: "PREMIUM", priceCents: 1399, name: "Paramount+" },
        { service: "MAX", planTier: "STANDARD", priceCents: 1599, name: "Max" },
      ]),
      titlesJson: JSON.stringify([
        { slug: "dexter-resurrection-s2", name: "Dexter: Resurrection S2", service: "PARAMOUNT", why: "Finale Jan 8 — binge the full season" },
        { slug: "the-white-lotus-s3", name: "The White Lotus S3", service: "MAX", why: "Complete — binge all 8 episodes" },
      ]),
      totalCents: 2998,
      actionJson: JSON.stringify({
        cancel: [{ service: "NETFLIX", name: "Netflix", priceCents: 1549, reason: "You finished Stranger Things S5 in December. Nothing else on your list is on Netflix right now." }],
        subscribe: [{ service: "MAX", name: "Max", planTier: "STANDARD", priceCents: 1599, reason: "White Lotus S3 is fully out on Max. Subscribe after the Dexter finale (Jan 8) and binge both." }],
      }),
      savingsCents: currentMonthlyCents - 2998,
      note: "Dexter S2 finale drops Jan 8. Subscribe Max the same day — White Lotus S3 is fully out. Cancel Netflix Jan 1 since Stranger Things is done.",
    },
    {
      yearMonth: 202702,
      servicesJson: JSON.stringify([
        { service: "MAX", planTier: "STANDARD", priceCents: 1599, name: "Max" },
        { service: "APPLETV", planTier: "STANDARD", priceCents: 999, name: "Apple TV+" },
      ]),
      titlesJson: JSON.stringify([
        { slug: "the-white-lotus-s3", name: "The White Lotus S3", service: "MAX", why: "Wrap up any remaining episodes" },
        { slug: "severance-s3", name: "Severance S3", service: "APPLETV", why: "Full season drops Jan 24 — perfect February binge" },
      ]),
      totalCents: 2598,
      actionJson: JSON.stringify({
        cancel: [{ service: "PARAMOUNT", name: "Paramount+", priceCents: 1399, reason: "Dexter S2 is finished. No new Paramount+ must-watches until fall." }],
        subscribe: [{ service: "APPLETV", name: "Apple TV+", planTier: "STANDARD", priceCents: 999, reason: "Severance S3 drops Jan 24. Subscribe Feb 1 for the cheapest catch-up window." }],
      }),
      savingsCents: currentMonthlyCents - 2598,
      note: "Cancel Paramount+ — Dexter is done. Subscribe Apple TV+ for Severance S3 (all episodes drop Jan 24). Max + Apple TV+ is your cheapest month at $25.98.",
    },
    {
      yearMonth: 202703,
      servicesJson: JSON.stringify([
        { service: "HULU", planTier: "STANDARD", priceCents: 1799, name: "Hulu" },
        { service: "APPLETV", planTier: "STANDARD", priceCents: 999, name: "Apple TV+" },
      ]),
      titlesJson: JSON.stringify([
        { slug: "the-bear-s4", name: "The Bear S4", service: "HULU", why: "Full season drops Mar 12 — binge it fresh" },
        { slug: "abbott-elementary-s5", name: "Abbott Elementary S5", service: "HULU", why: "Still airing — catch up on new episodes" },
        { slug: "severance-s3", name: "Severance S3", service: "APPLETV", why: "Wrap up any remaining episodes" },
      ]),
      totalCents: 2798,
      actionJson: JSON.stringify({
        cancel: [{ service: "MAX", name: "Max", priceCents: 1599, reason: "White Lotus is finished and nothing else on your list streams on Max right now." }],
        subscribe: [{ service: "HULU", name: "Hulu", planTier: "STANDARD", priceCents: 1799, reason: "The Bear S4 drops Mar 12 and Abbott Elementary is still running. One month covers both." }],
      }),
      savingsCents: currentMonthlyCents - 2798,
      note: "Cancel Max, re-subscribe Hulu. The Bear S4 drops Mar 12 — your biggest must-watch of the month. Abbott Elementary is still airing here too.",
    },
    {
      yearMonth: 202704,
      servicesJson: JSON.stringify([
        { service: "HULU", planTier: "STANDARD", priceCents: 1799, name: "Hulu" },
        { service: "DISNEY", planTier: "STANDARD", priceCents: 1399, name: "Disney+" },
      ]),
      titlesJson: JSON.stringify([
        { slug: "the-bear-s4", name: "The Bear S4", service: "HULU", why: "Wrap up Bear S4 if needed" },
        { slug: "andor-s2", name: "Andor S2", service: "DISNEY", why: "Full season drops Mar 26 — perfect April binge" },
        { slug: "abbott-elementary-s5", name: "Abbott Elementary S5", service: "HULU", why: "Season finale month" },
      ]),
      totalCents: 3198,
      actionJson: JSON.stringify({
        cancel: [{ service: "APPLETV", name: "Apple TV+", priceCents: 999, reason: "Severance S3 is finished. Nothing else on your list is on Apple TV+ right now." }],
        subscribe: [{ service: "DISNEY", name: "Disney+", planTier: "STANDARD", priceCents: 1399, reason: "Andor S2 drops Mar 26. Subscribe April 1 and binge the whole season in one month." }],
      }),
      savingsCents: currentMonthlyCents - 3198,
      note: "Cancel Apple TV+, subscribe Disney+. Andor S2 is fully out by April — one month is all you need. Abbott Elementary wraps its season this month too.",
    },
    {
      yearMonth: 202705,
      servicesJson: JSON.stringify([
        { service: "NETFLIX", planTier: "STANDARD", priceCents: 1549, name: "Netflix" },
      ]),
      titlesJson: JSON.stringify([
        { slug: "fallout-s2", name: "Fallout S2", service: "PRIME", why: "Not yet — drops May 15. Consider adding Prime next month." },
      ]),
      totalCents: 1549,
      actionJson: JSON.stringify({
        cancel: [
          { service: "HULU", name: "Hulu", priceCents: 1799, reason: "Bear S4 and Abbott S5 are both wrapped up for the season." },
          { service: "DISNEY", name: "Disney+", priceCents: 1399, reason: "Andor S2 is finished. No must-watches on Disney+ until fall." },
        ],
        subscribe: [{ service: "NETFLIX", name: "Netflix", planTier: "STANDARD", priceCents: 1549, reason: "Several new Netflix originals drop in May. Good catch-up month." }],
      }),
      savingsCents: currentMonthlyCents - 1549,
      note: "Your lightest month — just Netflix at $15.49. Cancel Hulu and Disney+ once you wrap Andor and Abbott. Fallout S2 drops May 15 on Prime if you want to add it.",
    },
  ];

  for (const m of months) {
    await prisma.rotationMonth.create({ data: { ...m, userId: user.id } });
  }

  // ── Savings summary ──────────────────────────────────────────────────
  const avgOptimized = Math.round(
    months.reduce((sum, m) => sum + m.totalCents, 0) / months.length,
  );

  await prisma.savingsSummary.create({
    data: {
      userId: user.id,
      currentMonthlyCents: currentMonthlyCents,
      optimizedMonthlyCents: avgOptimized,
      lifetimeCents: 0,
    },
  });

  console.log("✓ Seed complete.");
  console.log(`  User: ${user.email}`);
  console.log(`  Titles: ${titles.length}`);
  console.log(`  Watchlist items: ${watchlistItems.length}`);
  console.log(`  Current spend: $${(currentMonthlyCents / 100).toFixed(2)}/mo`);
  console.log(`  Optimized avg: $${(avgOptimized / 100).toFixed(2)}/mo`);
  console.log(
    `  Annual savings: $${(((currentMonthlyCents - avgOptimized) / 100) * 12).toFixed(0)}/yr`,
  );
}

main()
  .catch((e) => {
    console.error("Seed error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
