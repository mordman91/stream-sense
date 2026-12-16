import { getAuthUser } from "@/lib/getUser";
import { prisma } from "@/lib/prisma";

export async function POST(req: Request) {
  try {
    const user = await getAuthUser();
    if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

    const { service } = await req.json();

    await prisma.subscription.updateMany({
      where: { userId: user.id, service, status: "ACTIVE" },
      data: { status: "CANCELLED" },
    });

    return Response.json({ ok: true });
  } catch (err: any) {
    return Response.json({ error: String(err?.message ?? err) }, { status: 500 });
  }
}
