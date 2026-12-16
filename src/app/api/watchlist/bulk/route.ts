import { getAuthUser } from "@/lib/getUser";
import { bulkAddToWatchlist } from "@/lib/titleUtils";
import { regeneratePlan } from "@/lib/optimizer";

export async function POST(req: Request) {
  try {
    const user = await getAuthUser();
    if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

    const { items } = await req.json();
    if (!Array.isArray(items) || items.length === 0) {
      return Response.json({ error: "items array required" }, { status: 400 });
    }

    const result = await bulkAddToWatchlist(user.id, items);
    await regeneratePlan(user.id);

    return Response.json({ ...result, planRegenerated: true });
  } catch (err: any) {
    console.error("bulk watchlist error:", err);
    return Response.json({ error: err.message ?? "Bulk add failed" }, { status: 500 });
  }
}
