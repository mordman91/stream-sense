import { getAuthUser } from "@/lib/getUser";
import { prisma } from "@/lib/prisma";
import { SERVICE_META } from "@/lib/services";

export async function POST(req: Request) {
  try {
    const user = await getAuthUser();
    if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

    const body = await req.json();
    const service = String(body.service).toUpperCase();
    const price = Number.isFinite(body.monthlyPrice)
      ? body.monthlyPrice
      : (SERVICE_META as any)[service]?.defaultPriceCents ?? 999;

    await prisma.subscription.upsert({
      where: { userId_service: { userId: user.id, service } },
      create: { userId: user.id, service, status: "ACTIVE", monthlyPrice: price },
      update: { status: "ACTIVE", monthlyPrice: price },
    });

    return Response.json({ ok: true });
  } catch (err: any) {
    return Response.json({ error: String(err?.message ?? err) }, { status: 500 });
  }
}
