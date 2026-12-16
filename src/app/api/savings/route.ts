import { getAuthUser } from "@/lib/getUser";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const user = await getAuthUser();
    if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

    const s = await prisma.savingsSummary.findUnique({ where: { userId: user.id } });
    return Response.json({
      current: s?.currentMonthlyCents ?? 0,
      optimized: s?.optimizedMonthlyCents ?? 0,
      lifetime: s?.lifetimeCents ?? 0,
      monthlyDiff: (s?.currentMonthlyCents ?? 0) - (s?.optimizedMonthlyCents ?? 0),
      annualDiff: ((s?.currentMonthlyCents ?? 0) - (s?.optimizedMonthlyCents ?? 0)) * 12,
    });
  } catch (err: any) {
    console.error("savings error:", err);
    return Response.json({ error: String(err?.message ?? err) }, { status: 500 });
  }
}
