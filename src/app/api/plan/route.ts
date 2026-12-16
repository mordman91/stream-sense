import { getAuthUser } from "@/lib/getUser";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const user = await getAuthUser();
    if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

    const months = await prisma.rotationMonth.findMany({
      where: { userId: user.id },
      orderBy: { yearMonth: "asc" },
    });

    return Response.json(
      months.map((m) => ({
        ...m,
        services: JSON.parse(m.servicesJson),
        titles: JSON.parse(m.titlesJson),
        action: JSON.parse(m.actionJson),
      })),
    );
  } catch (err: any) {
    console.error("plan error:", err);
    return Response.json({ error: String(err?.message ?? err) }, { status: 500 });
  }
}
