"use client";
import { useState, Suspense } from "react";
import { signIn } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get("callbackUrl") ?? "/dashboard";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    const res = await signIn("credentials", {
      email, password, redirect: false,
    });
    setLoading(false);
    if (res?.error) {
      setError("Invalid email or password.");
    } else {
      router.push(callbackUrl);
      router.refresh();
    }
  }

  return (
    <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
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
          autoFocus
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
          placeholder="••••••••"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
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
        {loading ? "Signing in…" : "Sign in →"}
      </button>
      <p className="muted" style={{ textAlign: "center", fontSize: "0.85rem", marginTop: "0.5rem" }}>
        No account?{" "}
        <Link href="/signup" style={{ color: "var(--green)" }}>
          Sign up free
        </Link>
      </p>
    </form>
  );
}

export default function LoginPage() {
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
            Sign in to your account
          </p>
        </div>
        <div className="card" style={{ padding: "2rem" }}>
          <Suspense>
            <LoginForm />
          </Suspense>
        </div>
      </div>
    </main>
  );
}
