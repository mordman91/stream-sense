import { getAuthUser } from "@/lib/getUser";
import { prisma } from "@/lib/prisma";

export async function POST(req: Request) {
  try {
    const user = await getAuthUser();
    if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

    const { access_token, refresh_token, expires_in } = await req.json();
    if (!access_token) {
      return Response.json({ error: "access_token required" }, { status: 400 });
    }

    const expiresAt =
      typeof expires_in === "number"
        ? new Date(Date.now() + expires_in * 1000).toISOString()
        : null;

    await prisma.user.update({
      where: { id: user.id },
      data: {
        traktAccessToken: access_token,
        traktRefreshToken: refresh_token ?? null,
        traktTokenExpiry: expiresAt,
      },
    });

    return Response.json({ ok: true });
  } catch (err: any) {
    console.error("Trakt token save failed:", err);
    return Response.json({ error: err.message ?? "Failed to save token" }, { status: 500 });
  }
}
