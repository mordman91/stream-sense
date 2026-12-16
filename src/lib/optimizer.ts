import { prisma } from "./prisma";
import { getServiceName, getTierPrice } from "./services";

const PRIORITY_WEIGHT: Record<string, number> = {
  MUST_NOW: 10,
  CAN_WAIT: 3,
  SOMEDAY: 1,
};

function yyyymm(d: Date): number {
  return d.getFullYear() * 100 + (d.getMonth() + 1);
}

function addMonths(d: Date, n: number): Date {
  const r = new Date(d);
  r.setDate(1);
  r.setMonth(r.getMonth() + n);
  return r;
}

function endOfMonth(ym: number): Date {
  const y = Math.floor(ym / 100);
  const m = ym % 100;
  return new Date(y, m, 0, 23, 59, 59); // last ms of last day
}

export async function regeneratePlan(userId: string): Promise<void> {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw new Error("User not found");

  const watchlist = await prisma.watchlistItem.findMany({
    where: { userId },
    include: { title: true },
  });

  const activeSubs = await prisma.subscription.findMany({
    where: { userId, status: "ACTIVE" },
  });
  const currentSpendCents = activeSubs.reduce((s, x) => s + x.monthlyPrice, 0);

  const now = new Date();
  const months = Array.from({ length: 6 }, (_, i) => yyyymm(addMonths(now, i)));

  const scheduledIds = new Set<string>();
  let prevServices: string[] = activeSubs.map((s) => s.service);
  const monthPlans: any[] = [];

  for (const ym of months) {
    const cutoff = endOfMonth(ym);

    // Titles that are watchable this month and not yet fully scheduled
    const available = watchlist.filter((w) => {
      const t = w.title;
      if (!t.service || t.service === "UNKNOWN") return false;

      // AIRING shows are never "done" — new episodes keep coming, so never exclude by scheduledIds
      if (t.status === "AIRING" && !t.bingeReadyDate) return true;

      // COMPLETE or binge-ready: skip once already placed in a prior month
      if (scheduledIds.has(w.titleId)) return false;

      if (t.status === "COMPLETE") return true;

      if (t.bingeReadyDate) return new Date(t.bingeReadyDate) <= cutoff;

      if (t.status === "UPCOMING" && t.premiereDate) {
        return new Date(t.premiereDate) <= cutoff;
      }
      return false;
    });

    // Score services by weighted priority sum
    const scores = new Map<string, { score: number; tier: string; items: typeof available }>();
    for (const w of available) {
      const { service, planTier } = w.title;
      const existing = scores.get(service) ?? { score: 0, tier: planTier, items: [] };
      existing.score += PRIORITY_WEIGHT[w.priority] ?? 1;
      existing.items.push(w);
      scores.set(service, existing);
    }

    const sorted = [...scores.entries()].sort((a, b) => b[1].score - a[1].score);
    const selected = sorted.slice(0, user.maxServices);

    if (selected.length === 0) {
      // Nothing to watch this month — cancel whatever is still running
      const prevServicesList: any[] = monthPlans.length > 0
        ? (monthPlans[monthPlans.length - 1].services as any[])
        : activeSubs.map((s) => ({
            service: s.service,
            name: getServiceName(s.service),
            priceCents: s.monthlyPrice,
          }));

      const cancelAll = prevServicesList.map((s: any) => ({
        service: s.service,
        name: getServiceName(s.service),
        priceCents: s.priceCents,
        reason: `No more ${getServiceName(s.service)} titles in your watchlist.`,
      }));

      monthPlans.push({
        yearMonth: ym,
        services: [],
        titles: [],
        totalCents: 0,
        action: { cancel: cancelAll, subscribe: [] },
        savingsCents: currentSpendCents,
        note: cancelAll.length
          ? `Cancel ${cancelAll.map((c: any) => c.name).join(" + ")}. All your watchlist titles are covered — add more to keep the plan going.`
          : "Nothing to watch — add more titles to your watchlist.",
      });
      prevServices = [];
      continue;
    }

    const thisMonthTitles: any[] = [];
    for (const [svc, { items }] of selected) {
      for (const w of items) {
        // AIRING shows with no bingeReadyDate stay in the pool — new episodes keep coming
        const isOngoing = w.title.status === "AIRING" && !w.title.bingeReadyDate;
        if (!isOngoing) scheduledIds.add(w.titleId);
        thisMonthTitles.push({ slug: w.title.slug, name: w.title.name, service: svc, status: w.title.status });
      }
    }

    const servicesArr = selected.map(([svc, { tier }]) => ({
      service: svc,
      planTier: tier,
      priceCents: getTierPrice(svc, tier) || 999,
      name: getServiceName(svc),
    }));

    const totalCents = servicesArr.reduce((s, x) => s + x.priceCents, 0);

    const prevSet = new Set(prevServices);
    const currSet = new Set(selected.map(([k]) => k));
    const toCancel = [...prevSet].filter((s) => !currSet.has(s));
    const toSubscribe = [...currSet].filter((s) => !prevSet.has(s));

    const cancelActions = toCancel.map((s) => ({
      service: s,
      name: getServiceName(s),
      priceCents: activeSubs.find((sub) => sub.service === s)?.monthlyPrice ?? 0,
      reason: `Nothing left on your ${getServiceName(s)} watchlist this month.`,
    }));

    const subscribeActions = toSubscribe.map((s) => {
      const info = servicesArr.find((x) => x.service === s)!;
      const titles = thisMonthTitles.filter((t) => t.service === s).map((t) => t.name);
      return {
        service: s,
        name: getServiceName(s),
        planTier: info.planTier,
        priceCents: info.priceCents,
        reason: `${titles.slice(0, 2).join(" and ")} ${titles.length === 1 ? "is" : "are"} ready on ${getServiceName(s)}.`,
      };
    });

    const keepServices = [...currSet].filter((s) => prevSet.has(s));
    const noteParts: string[] = [];
    if (cancelActions.length) noteParts.push(`Cancel ${cancelActions.map((c) => c.name).join(" + ")}.`);
    if (subscribeActions.length) noteParts.push(`Subscribe ${subscribeActions.map((s) => s.name).join(" + ")}.`);
    if (keepServices.length) noteParts.push(`Keep your existing ${keepServices.map((s) => getServiceName(s)).join(" + ")}.`);
    const watchNames = thisMonthTitles.slice(0, 3).map((t) => t.name).join(", ");
    if (watchNames) noteParts.push(`Watch: ${watchNames}.`);

    monthPlans.push({
      yearMonth: ym,
      services: servicesArr,
      titles: thisMonthTitles,
      totalCents,
      action: { cancel: cancelActions, subscribe: subscribeActions },
      savingsCents: Math.max(0, currentSpendCents - totalCents),
      note: noteParts.join(" ") || "No changes needed this month.",
    });

    prevServices = [...currSet];
  }

  // Persist
  await prisma.rotationMonth.deleteMany({ where: { userId } });
  for (const plan of monthPlans) {
    await prisma.rotationMonth.create({
      data: {
        userId,
        yearMonth: plan.yearMonth,
        servicesJson: JSON.stringify(plan.services),
        titlesJson: JSON.stringify(plan.titles),
        totalCents: plan.totalCents,
        actionJson: JSON.stringify(plan.action),
        savingsCents: plan.savingsCents,
        note: plan.note,
      },
    });
  }

  // Update savings summary
  const avgOptimized = monthPlans.length
    ? Math.round(monthPlans.reduce((s, m) => s + m.totalCents, 0) / monthPlans.length)
    : 0;

  await prisma.savingsSummary.upsert({
    where: { userId },
    create: { userId, currentMonthlyCents: currentSpendCents, optimizedMonthlyCents: avgOptimized },
    update: { currentMonthlyCents: currentSpendCents, optimizedMonthlyCents: avgOptimized },
  });
}
