import { getAuthUser } from "@/lib/getUser";
import { prisma } from "@/lib/prisma";
import { regeneratePlan } from "@/lib/optimizer";

export async function POST() {
  try {
    const user = await getAuthUser();
    if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

    await regeneratePlan(user.id);

    const plan = await prisma.rotationMonth.findMany({
      where: { userId: user.id },
      orderBy: { yearMonth: "asc" },
    });

    return Response.json({
      ok: true,
      months: plan.length,
      plan: plan.map((m) => ({
        ...m,
        services: JSON.parse(m.servicesJson),
        titles: JSON.parse(m.titlesJson),
        action: JSON.parse(m.actionJson),
      })),
    });
  } catch (err: any) {
    console.error("regenerate error:", err);
    return Response.json({ error: err.message ?? "Regeneration failed" }, { status: 500 });
  }
}
