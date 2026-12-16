import { getAuthUser } from "@/lib/getUser";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const user = await getAuthUser();
    if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

    const now = new Date();
    const yearMonth = now.getFullYear() * 100 + (now.getMonth() + 1);

    const currentMonth = await prisma.rotationMonth.findFirst({
      where: { userId: user.id, yearMonth },
    });

    const fallback = await prisma.rotationMonth.findFirst({
      where: { userId: user.id },
      orderBy: { yearMonth: "asc" },
    });

    const month = currentMonth ?? fallback;
    if (!month) return Response.json([]);

    const action = JSON.parse(month.actionJson);
    const recs: any[] = [];

    for (const c of action.cancel ?? []) {
      recs.push({ action: "CANCEL", service: c.service, serviceName: c.name, reason: c.reason, estSavingsCents: c.priceCents });
    }
    for (const s of action.subscribe ?? []) {
      recs.push({ action: "SUBSCRIBE", service: s.service, serviceName: s.name, planTier: s.planTier, reason: s.reason, priceCents: s.priceCents });
    }

    return Response.json(recs);
  } catch (err: any) {
    console.error("recommendations error:", err);
    return Response.json({ error: String(err?.message ?? err) }, { status: 500 });
  }
}
