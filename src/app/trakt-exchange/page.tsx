"use client";

import { useEffect, useState, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";

function TraktExchangeInner() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [status, setStatus] = useState<"exchanging" | "saving" | "done" | "error">("exchanging");
  const [error, setError] = useState("");

  useEffect(() => {
    const code = searchParams.get("code");
    const verifier = searchParams.get("verifier");
    const returnTo = searchParams.get("returnTo") ?? "/onboarding?source=trakt";

    if (!code || !verifier) {
      setError("Missing OAuth parameters. Please try connecting again.");
      setStatus("error");
      return;
    }

    const clientId = process.env.NEXT_PUBLIC_TRAKT_CLIENT_ID!;
    const redirectUri = process.env.NEXT_PUBLIC_TRAKT_REDIRECT_URI!;

    async function exchange() {
      try {
        // This fetch runs in the browser — Cloudflare sees a real browser request.
        const tokenRes = await fetch("https://api.trakt.tv/oauth/token", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "trakt-api-key": clientId,
            "trakt-api-version": "2",
          },
          body: JSON.stringify({
            code,
            client_id: clientId,
            redirect_uri: redirectUri,
            grant_type: "authorization_code",
            code_verifier: verifier,
          }),
        });

        if (!tokenRes.ok) {
          const text = await tokenRes.text().catch(() => "");
          throw new Error(`Trakt responded ${tokenRes.status}: ${text.slice(0, 300)}`);
        }

        const tok = await tokenRes.json();
        setStatus("saving");

        // Store the token server-side
        const saveRes = await fetch("/api/connect/trakt/token", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            access_token: tok.access_token,
            refresh_token: tok.refresh_token ?? null,
            expires_in: tok.expires_in ?? null,
          }),
        });

        if (!saveRes.ok) {
          const saveData = await saveRes.json().catch(() => ({}));
          throw new Error(saveData.error ?? "Failed to save token");
        }

        setStatus("done");
        router.replace(returnTo);
      } catch (err: any) {
        setError(err.message ?? "Unknown error");
        setStatus("error");
      }
    }

    exchange();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: "1rem",
        padding: "2rem",
        textAlign: "center",
      }}
    >
      {status === "exchanging" && (
        <>
          <div style={{ fontSize: "2rem" }}>🔄</div>
          <div style={{ fontWeight: 600 }}>Connecting to Trakt…</div>
          <div style={{ color: "var(--muted)", fontSize: "0.875rem" }}>Exchanging authorization code</div>
        </>
      )}
      {status === "saving" && (
        <>
          <div style={{ fontSize: "2rem" }}>💾</div>
          <div style={{ fontWeight: 600 }}>Almost there…</div>
          <div style={{ color: "var(--muted)", fontSize: "0.875rem" }}>Saving your credentials</div>
        </>
      )}
      {status === "done" && (
        <>
          <div style={{ fontSize: "2rem" }}>✅</div>
          <div style={{ fontWeight: 600, color: "var(--green)" }}>Connected!</div>
          <div style={{ color: "var(--muted)", fontSize: "0.875rem" }}>Redirecting…</div>
        </>
      )}
      {status === "error" && (
        <>
          <div style={{ fontSize: "2rem" }}>⚠️</div>
          <div style={{ fontWeight: 600, color: "var(--red)" }}>Connection failed</div>
          <div
            style={{
              color: "var(--muted)",
              fontSize: "0.8rem",
              maxWidth: 480,
              lineHeight: 1.6,
              background: "rgba(239,68,68,0.08)",
              border: "1px solid rgba(239,68,68,0.2)",
              borderRadius: 10,
              padding: "0.75rem 1rem",
            }}
          >
            {error}
          </div>
          <a href="/connect" className="btn btn-outline" style={{ marginTop: "0.5rem" }}>
            ← Try again
          </a>
        </>
      )}
    </div>
  );
}

export default function TraktExchangePage() {
  return (
    <Suspense fallback={
      <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <div style={{ color: "var(--muted)" }}>Connecting…</div>
      </div>
    }>
      <TraktExchangeInner />
    </Suspense>
  );
}
