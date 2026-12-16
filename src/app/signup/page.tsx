"use client";
import { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function SignupPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");

    const res = await fetch("/api/auth/signup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, password }),
    });
    const data = await res.json();

    if (!res.ok) {
      setError(data.error ?? "Signup failed.");
      setLoading(false);
      return;
    }

    // Auto sign in after signup
    await signIn("credentials", { email, password, redirect: false });
    router.push("/onboarding");
    router.refresh();
  }

  return (
    <main style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", padding: "2rem" }}>
      <div style={{ width: "100%", maxWidth: 400 }}>
        <div style={{ textAlign: "center", marginBottom: "2rem" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "0.5rem", marginBottom: "0.75rem" }}>
            <svg width="22" height="22" viewBox="0 0 18 18" fill="none">
              <polygon points="4,2 16,9 4,16" fill="var(--green)" />
            </svg>
            <span style={{ fontWeight: 800, fontSize: "1.3rem" }}>StreamSense</span>
          </div>
          <p className="muted" style={{ fontSize: "0.9rem" }}>
            Watch smarter. Pay for less.
          </p>
        </div>
        <div className="card" style={{ padding: "2rem" }}>
          <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
            <div>
              <label className="muted" style={{ fontSize: "0.78rem", fontWeight: 500, display: "block", marginBottom: "0.4rem" }}>
                Name
              </label>
              <input
                className="input"
                type="text"
                placeholder="Your name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                autoFocus
                style={{ width: "100%" }}
              />
            </div>
            <div>
              <label className="muted" style={{ fontSize: "0.78rem", fontWeight: 500, display: "block", marginBottom: "0.4rem" }}>
                Email
              </label>
              <input
                className="input"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                style={{ width: "100%" }}
              />
            </div>
            <div>
              <label className="muted" style={{ fontSize: "0.78rem", fontWeight: 500, display: "block", marginBottom: "0.4rem" }}>
                Password
              </label>
              <input
                className="input"
                type="password"
                placeholder="Min. 8 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={8}
                style={{ width: "100%" }}
              />
            </div>
            {error && (
              <div style={{ color: "var(--red)", fontSize: "0.85rem" }}>{error}</div>
            )}
            <button
              type="submit"
              className="btn btn-green"
              disabled={loading}
              style={{ opacity: loading ? 0.6 : 1, justifyContent: "center" }}
            >
              {loading ? "Creating account…" : "Create free account →"}
            </button>
            <p className="muted" style={{ textAlign: "center", fontSize: "0.85rem", marginTop: "0.5rem" }}>
              Already have an account?{" "}
              <Link href="/login" style={{ color: "var(--green)" }}>
                Sign in
              </Link>
            </p>
          </form>
        </div>
      </div>
    </main>
  );
}
