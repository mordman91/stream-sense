import { getAuthUser } from "@/lib/getUser";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const user = await getAuthUser();
    if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

    const subs = await prisma.subscription.findMany({
      where: { userId: user.id },
      orderBy: { monthlyPrice: "desc" },
    });

    return Response.json(subs);
  } catch (err: any) {
    return Response.json({ error: String(err?.message ?? err) }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const user = await getAuthUser();
    if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

    const body = await req.json();
    const { service, planTier, monthlyPrice, renewalDate, status } = body;

    const sub = await prisma.subscription.upsert({
      where: { userId_service: { userId: user.id, service } },
      create: {
        userId: user.id,
        service,
        planTier: planTier ?? "STANDARD",
        monthlyPrice: Math.round(monthlyPrice),
        renewalDate: renewalDate ?? null,
        status: status ?? "ACTIVE",
      },
      update: {
        planTier: planTier ?? "STANDARD",
        monthlyPrice: Math.round(monthlyPrice),
        renewalDate: renewalDate ?? null,
        status: status ?? "ACTIVE",
      },
    });

    return Response.json(sub);
  } catch (err: any) {
    return Response.json({ error: String(err?.message ?? err) }, { status: 500 });
  }
}
