import { getAuthUser } from "@/lib/getUser";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const user = await getAuthUser();
    if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

    const activeSubs = await prisma.subscription.findMany({
      where: { userId: user.id, status: "ACTIVE" },
    });
    const activeServices = new Set(activeSubs.map((s) => s.service));

    const watchlist = await prisma.watchlistItem.findMany({
      where: { userId: user.id, priority: { in: ["MUST_NOW", "CAN_WAIT"] } },
      include: { title: true },
    });

    const tonight = watchlist
      .filter((w) => activeServices.has(w.title.service) && w.title.status === "COMPLETE")
      .map((w) => ({
        id: w.title.id,
        name: w.title.name,
        service: w.title.service,
        priority: w.priority,
        when: "Available now",
      }));

    return Response.json(tonight);
  } catch (err: any) {
    console.error("upnext error:", err);
    return Response.json({ error: String(err?.message ?? err) }, { status: 500 });
  }
}
