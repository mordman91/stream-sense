import { auth } from "./auth";
import { prisma } from "./prisma";
import type { User } from "@prisma/client";

/** Get the authenticated user from the JWT session, or null if not signed in. */
export async function getAuthUser(): Promise<User | null> {
  const session = await auth();
  const id = session?.user?.id;
  if (!id) return null;
  return prisma.user.findUnique({ where: { id } });
}
