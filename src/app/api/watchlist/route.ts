import { getAuthUser } from "@/lib/getUser";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const user = await getAuthUser();
    if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

    const items = await prisma.watchlistItem.findMany({
      where: { userId: user.id },
      include: { title: true },
      orderBy: { addedAt: "desc" },
    });

    const priorityOrder = { MUST_NOW: 0, CAN_WAIT: 1, SOMEDAY: 2 };
    items.sort(
      (a, b) =>
        (priorityOrder[a.priority as keyof typeof priorityOrder] ?? 3) -
        (priorityOrder[b.priority as keyof typeof priorityOrder] ?? 3),
    );

    return Response.json(items);
  } catch (err: any) {
    console.error("watchlist error:", err);
    return Response.json({ error: String(err?.message ?? err) }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const user = await getAuthUser();
    if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

    const { slug, priority } = await req.json();

    const title = await prisma.title.findUnique({ where: { slug } });
    if (!title) return Response.json({ error: "Title not found" }, { status: 404 });

    const item = await prisma.watchlistItem.upsert({
      where: { userId_titleId: { userId: user.id, titleId: title.id } },
      create: { userId: user.id, titleId: title.id, priority: priority ?? "CAN_WAIT" },
      update: { priority: priority ?? "CAN_WAIT" },
      include: { title: true },
    });

    return Response.json(item);
  } catch (err: any) {
    return Response.json({ error: String(err?.message ?? err) }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const user = await getAuthUser();
    if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

    const { slug } = await req.json();

    const title = await prisma.title.findUnique({ where: { slug } });
    if (!title) return Response.json({ error: "Title not found" }, { status: 404 });

    await prisma.watchlistItem.deleteMany({ where: { userId: user.id, titleId: title.id } });

    return Response.json({ ok: true });
  } catch (err: any) {
    return Response.json({ error: String(err?.message ?? err) }, { status: 500 });
  }
}
