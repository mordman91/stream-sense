import type { Metadata } from "next";
import { Geist } from "next/font/google";
import "./globals.css";
import Link from "next/link";
import { auth } from "@/lib/auth";
import { SignOutButton } from "@/components/SignOutButton";

const geist = Geist({ subsets: ["latin"], variable: "--font-geist" });

export const metadata: Metadata = {
  title: "StreamSense — Smart Streaming Rotation Planner",
  description:
    "Watch everything you love. Pay for one or two services at a time. StreamSense builds your month-by-month rotation plan.",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  const user = session?.user;

  return (
    <html lang="en">
      <body className={geist.variable}>
        <nav className="nav">
          <div className="nav-inner">
            <Link href={user ? "/dashboard" : "/"} className="nav-logo">
              <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                <polygon points="4,2 16,9 4,16" fill="var(--green)" />
              </svg>
              StreamSense
            </Link>

            {user ? (
              <>
                <div className="nav-links">
                  <Link href="/dashboard">Dashboard</Link>
                  <Link href="/connect">Connect</Link>
                  <Link href="/manage">My Services</Link>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", marginLeft: "auto" }}>
                  <span className="muted" style={{ fontSize: "0.78rem" }}>{user.email}</span>
                  <SignOutButton />
                </div>
              </>
            ) : (
              <div style={{ display: "flex", gap: "0.5rem", marginLeft: "auto" }}>
                <Link href="/login" className="btn btn-outline btn-sm">Sign in</Link>
                <Link href="/signup" className="btn btn-green btn-sm">Get started</Link>
              </div>
            )}
          </div>
        </nav>
        {children}
      </body>
    </html>
  );
}
