import type { NextAuthConfig } from "next-auth";

/** Edge-safe auth config — no bcrypt, no Prisma. Used by middleware. */
export const authConfig = {
  pages: {
    signIn: "/login",
  },
  callbacks: {
    authorized({ auth, request: { nextUrl } }) {
      const isLoggedIn = !!auth?.user;
      const { pathname } = nextUrl;

      // Static assets and NextAuth internals — always pass through
      if (
        pathname.startsWith("/api/auth") ||
        pathname.startsWith("/_next") ||
        pathname.startsWith("/favicon")
      ) {
        return true;
      }

      // Auth pages — redirect logged-in users to dashboard
      if (pathname.startsWith("/login") || pathname.startsWith("/signup")) {
        if (isLoggedIn) return Response.redirect(new URL("/dashboard", nextUrl));
        return true;
      }

      // Landing page — always public
      if (pathname === "/") return true;

      // Everything else requires auth
      if (!isLoggedIn) {
        const loginUrl = new URL("/login", nextUrl);
        loginUrl.searchParams.set("callbackUrl", pathname);
        return Response.redirect(loginUrl);
      }

      return true;
    },
  },
  providers: [], // providers only needed in the full Node.js runtime config
} satisfies NextAuthConfig;
