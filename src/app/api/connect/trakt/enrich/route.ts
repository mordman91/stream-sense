import { getAuthUser } from "@/lib/getUser";
import { prisma } from "@/lib/prisma";
import { regeneratePlan } from "@/lib/optimizer";
import { makeSlug } from "@/lib/titleUtils";

export async function POST(req: Request) {
  try {
    const user = await getAuthUser();
    if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

    const { enrichments } = await req.json() as {
      enrichments: Array<{ name: string; year: string; service: string | null; planTier: string; status: string }>;
    };

    if (!Array.isArray(enrichments) || enrichments.length === 0) {
      return Response.json({ error: "enrichments array required" }, { status: 400 });
    }

    let updated = 0;
    let skipped = 0;

    for (const e of enrichments) {
      const slug = makeSlug(e.name);
      const existing = await prisma.title.findUnique({ where: { slug } });
      if (!existing) { skipped++; continue; }

      const patch: Record<string, string> = {};

      if (e.service && existing.service === "UNKNOWN") {
        patch.service = e.service;
        patch.planTier = e.planTier;
      }

      if (e.status && e.status !== existing.status) {
        patch.status = e.status;
      }

      if (Object.keys(patch).length === 0) { skipped++; continue; }

      await prisma.title.update({ where: { slug }, data: patch });
      updated++;
    }

    if (updated > 0) {
      await regeneratePlan(user.id);
    }

    return Response.json({ updated, skipped, planRegenerated: updated > 0 });
  } catch (err: any) {
    console.error("trakt enrich error:", err);
    return Response.json({ error: err.message ?? "Enrich failed" }, { status: 500 });
  }
}
