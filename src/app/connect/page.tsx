"use client";
import { useState, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { fetchTraktWatchlistFromBrowser } from "@/lib/trakt-browser";
import { SERVICES, getServiceColor, getServiceName, type ServiceKey } from "@/lib/services";
import { mutate } from "swr";

type ImportItem = {
  name: string;
  year: string;
  type: "SHOW" | "MOVIE";
  tmdbId: number | null;
  service: string | null;
  planTier: string;
  status: string;
  priority: string;
  source: string;
};

type ImportState = "idle" | "loading" | "review" | "confirming" | "done" | "error";

function ServiceBadge({ serviceKey }: { serviceKey: string | null }) {
  if (!serviceKey || serviceKey === "UNKNOWN") {
    return <span className="badge badge-muted">Unknown service</span>;
  }
  const color = getServiceColor(serviceKey);
  return (
    <span
      className="badge"
      style={{ background: color + "22", color, fontWeight: 700 }}
    >
      {getServiceName(serviceKey)}
    </span>
  );
}

function ImportCard({
  id,
  icon,
  name,
  tagline,
  description,
  inputLabel,
  inputPlaceholder,
  endpoint,
  extraBody,
  note,
  disabled,
  disabledReason,
}: {
  id: string;
  icon: string;
  name: string;
  tagline: string;
  description: string;
  inputLabel: string;
  inputPlaceholder: string;
  endpoint: string;
  extraBody?: Record<string, string>;
  note?: string;
  disabled?: boolean;
  disabledReason?: string;
}) {
  const [username, setUsername] = useState("");
  const [state, setState] = useState<ImportState>("idle");
  const [items, setItems] = useState<ImportItem[]>([]);
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [error, setError] = useState("");
  const [doneCount, setDoneCount] = useState(0);

  const handleImport = async () => {
    if (!username.trim()) return;
    setState("loading");
    setError("");
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: username.trim(), ...(extraBody ?? {}) }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Import failed");

      const list: ImportItem[] = data.items ?? [];
      setItems(list);
      setSelected(new Set(list.map((_: any, i: number) => i)));
      setState("review");
    } catch (err: any) {
      setError(err.message);
      setState("error");
    }
  };

  const handleConfirm = async () => {
    setState("confirming");
    const toAdd = items
      .filter((_, i) => selected.has(i))
      .map((item) => ({
        name: item.name,
        type: item.type,
        tmdbId: item.tmdbId,
        service: item.service,
        planTier: item.planTier,
        status: item.status,
        priority: item.priority,
        season: null,
      }));

    try {
      const res = await fetch("/api/watchlist/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items: toAdd }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Add failed");

      setDoneCount(data.added ?? toAdd.length);
      setState("done");
      // Invalidate SWR caches on the dashboard
      await mutate("/api/watchlist");
      await mutate("/api/plan");
      await mutate("/api/savings");
    } catch (err: any) {
      setError(err.message);
      setState("error");
    }
  };

  const reset = () => {
    setState("idle");
    setUsername("");
    setItems([]);
    setSelected(new Set());
    setError("");
  };

  return (
    <div
      className="card"
      style={{
        padding: "1.75rem",
        opacity: disabled ? 0.5 : 1,
        pointerEvents: disabled ? "none" : "auto",
      }}
    >
      {/* Header */}
      <div style={{ display: "flex", alignItems: "flex-start", gap: "1rem", marginBottom: "1rem" }}>
        <div
          style={{
            width: 44,
            height: 44,
            borderRadius: 12,
            background: "rgba(255,255,255,.06)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: "1.4rem",
            flexShrink: 0,
          }}
        >
          {icon}
        </div>
        <div>
          <div style={{ fontWeight: 700, fontSize: "1rem" }}>{name}</div>
          <div className="muted" style={{ fontSize: "0.8rem", marginTop: "0.15rem" }}>
            {tagline}
          </div>
        </div>
        {disabled && (
          <span className="badge badge-muted" style={{ marginLeft: "auto" }}>
            {disabledReason ?? "Coming soon"}
          </span>
        )}
      </div>

      <p className="muted" style={{ fontSize: "0.875rem", lineHeight: 1.6, marginBottom: "1.25rem" }}>
        {description}
      </p>

      {note && (
        <div
          className="badge badge-amber"
          style={{ display: "inline-flex", marginBottom: "1.25rem", fontSize: "0.75rem" }}
        >
          {note}
        </div>
      )}

      {/* Idle / Error: show input */}
      {(state === "idle" || state === "error") && (
        <div style={{ display: "flex", flexDirection: "column", gap: "0.6rem" }}>
          <label className="muted" style={{ fontSize: "0.78rem", fontWeight: 500 }}>
            {inputLabel}
          </label>
          <div style={{ display: "flex", gap: "0.5rem" }}>
            <input
              className="input"
              placeholder={inputPlaceholder}
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleImport()}
            />
            <button
              className="btn btn-green"
              onClick={handleImport}
              disabled={!username.trim()}
              style={{ opacity: !username.trim() ? 0.4 : 1, flexShrink: 0 }}
            >
              Import
            </button>
          </div>
          {state === "error" && (
            <div style={{ color: "var(--red)", fontSize: "0.8rem" }}>{error}</div>
          )}
        </div>
      )}

      {/* Loading */}
      {state === "loading" && (
        <div className="muted" style={{ fontSize: "0.875rem", display: "flex", alignItems: "center", gap: "0.5rem" }}>
          <span className="status-dot airing" />
          Fetching your list…
        </div>
      )}

      {/* Review */}
      {state === "review" && items.length > 0 && (
        <div>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              marginBottom: "0.75rem",
            }}
          >
            <div style={{ fontWeight: 600, fontSize: "0.9rem" }}>
              Found {items.length} title{items.length !== 1 ? "s" : ""}
            </div>
            <div style={{ display: "flex", gap: "0.5rem" }}>
              <button
                className="btn btn-ghost btn-sm"
                onClick={() => setSelected(new Set(items.map((_, i) => i)))}
              >
                All
              </button>
              <button
                className="btn btn-ghost btn-sm"
                onClick={() => setSelected(new Set())}
              >
                None
              </button>
            </div>
          </div>

          <div
            style={{
              maxHeight: 300,
              overflowY: "auto",
              display: "flex",
              flexDirection: "column",
              gap: "0.4rem",
              marginBottom: "1rem",
              paddingRight: "0.25rem",
            }}
          >
            {items.map((item, i) => {
              const on = selected.has(i);
              return (
                <div
                  key={i}
                  onClick={() =>
                    setSelected((s) => {
                      const next = new Set(s);
                      if (next.has(i)) next.delete(i);
                      else next.add(i);
                      return next;
                    })
                  }
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "0.75rem",
                    padding: "0.6rem 0.75rem",
                    borderRadius: 10,
                    background: on ? "rgba(34,197,94,.05)" : "rgba(255,255,255,.02)",
                    border: `1px solid ${on ? "rgba(34,197,94,.2)" : "var(--card-border)"}`,
                    cursor: "pointer",
                  }}
                >
                  <div
                    style={{
                      width: 16,
                      height: 16,
                      borderRadius: 4,
                      border: on ? "none" : "2px solid var(--card-border)",
                      background: on ? "var(--green)" : "transparent",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      flexShrink: 0,
                    }}
                  >
                    {on && (
                      <svg width="8" height="6" viewBox="0 0 8 6" fill="none">
                        <path d="M1 3L3 5L7 1" stroke="white" strokeWidth="1.5" strokeLinecap="round" />
                      </svg>
                    )}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div
                      style={{
                        fontWeight: 600,
                        fontSize: "0.85rem",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {item.name}
                      {item.year && (
                        <span className="muted" style={{ fontWeight: 400, marginLeft: "0.4rem" }}>
                          {item.year}
                        </span>
                      )}
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: "0.35rem", flexShrink: 0 }}>
                    <span className="badge badge-muted" style={{ fontSize: "0.65rem" }}>
                      {item.type}
                    </span>
                    <ServiceBadge serviceKey={item.service} />
                  </div>
                </div>
              );
            })}
          </div>

          <div style={{ display: "flex", gap: "0.6rem" }}>
            <button
              className="btn btn-green"
              onClick={handleConfirm}
              disabled={selected.size === 0}
              style={{ opacity: selected.size === 0 ? 0.4 : 1 }}
            >
              Add {selected.size} to watchlist →
            </button>
            <button className="btn btn-ghost" onClick={reset}>
              Cancel
            </button>
          </div>
        </div>
      )}

      {state === "review" && items.length === 0 && (
        <div>
          <div className="muted" style={{ fontSize: "0.875rem" }}>
            No titles found on this list.
          </div>
          <button className="btn btn-ghost btn-sm" style={{ marginTop: "0.75rem" }} onClick={reset}>
            Try again
          </button>
        </div>
      )}

      {/* Confirming */}
      {state === "confirming" && (
        <div className="muted" style={{ fontSize: "0.875rem", display: "flex", alignItems: "center", gap: "0.5rem" }}>
          <span className="status-dot airing" />
          Adding to watchlist & updating your plan…
        </div>
      )}

      {/* Done */}
      {state === "done" && (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "1rem",
          }}
        >
          <div>
            <div style={{ color: "var(--green)", fontWeight: 700 }}>
              ✓ {doneCount} title{doneCount !== 1 ? "s" : ""} added · plan updated
            </div>
            <div className="muted" style={{ fontSize: "0.8rem", marginTop: "0.2rem" }}>
              Your rotation plan has been recalculated.
            </div>
          </div>
          <div style={{ display: "flex", gap: "0.5rem" }}>
            <a href="/dashboard" className="btn btn-green btn-sm">
              View plan →
            </a>
            <button className="btn btn-ghost btn-sm" onClick={reset}>
              Import more
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function TraktConnectCard() {
  const searchParams = useSearchParams();
  const [state, setState] = useState<"idle" | "loading" | "review" | "confirming" | "done" | "error">("idle");
  const [items, setItems] = useState<ImportItem[]>([]);
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [error, setError] = useState("");
  const [doneCount, setDoneCount] = useState(0);
  const [isConnected, setIsConnected] = useState(false);

  // Check if already connected on mount
  useEffect(() => {
    fetch("/api/connect/trakt/credentials")
      .then((r) => r.json())
      .then((d) => setIsConnected(d.connected === true))
      .catch(() => {});
  }, []);

  function startSync() {
    setState("loading");
    setError("");
    fetchTraktWatchlistFromBrowser()
      .then((rawItems) => {
        if (rawItems.length === 0) { setError("No watchlist items found on your Trakt account."); setState("error"); return; }
        setItems(rawItems as ImportItem[]);
        setSelected(new Set(rawItems.map((_: any, i: number) => i)));
        setState("review");
      })
      .catch((err: Error) => { setError(err.message); setState("error"); });
  }

  // Auto-import after OAuth return
  useEffect(() => {
    const source = searchParams.get("source");
    const traktError = searchParams.get("trakt_error");
    if (traktError) {
      let msg = "Trakt connection failed.";
      if (traktError === "token_failed") {
        const detail = searchParams.get("trakt_detail");
        msg = detail
          ? `Trakt token exchange failed — ${decodeURIComponent(detail)}`
          : "Trakt token exchange failed. Check that the redirect URI in your Trakt app matches: http://localhost:3000/api/connect/trakt/callback";
      } else if (traktError === "bad_state") msg = "OAuth session expired. Please try again.";
      setError(msg);
      setState("error");
      return;
    }
    if (source === "trakt") {
      setState("loading");
      fetchTraktWatchlistFromBrowser()
        .then((items) => {
          if (items.length === 0) {
            setError("No watchlist items found on your Trakt account.");
            setState("error");
            return;
          }
          setItems(items as ImportItem[]);
          setSelected(new Set(items.map((_: any, i: number) => i)));
          setState("review");
        })
        .catch((err: Error) => { setError(err.message); setState("error"); });
    }
  }, [searchParams]);

  const handleConfirm = async () => {
    setState("confirming");
    const toAdd = items.filter((_, i) => selected.has(i)).map((item) => ({
      name: item.name, type: item.type, tmdbId: item.tmdbId,
      service: item.service, planTier: item.planTier, status: item.status, priority: item.priority,
    }));
    try {
      const res = await fetch("/api/watchlist/bulk", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items: toAdd }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Add failed");
      setDoneCount(data.added ?? toAdd.length);
      setState("done");
      await mutate("/api/watchlist");
      await mutate("/api/plan");
      await mutate("/api/savings");
    } catch (err: any) {
      setError(err.message);
      setState("error");
    }
  };

  const reset = () => { setState("idle"); setItems([]); setSelected(new Set()); setError(""); };

  return (
    <div className="card" style={{ padding: "1.75rem" }}>
      <div style={{ display: "flex", alignItems: "flex-start", gap: "1rem", marginBottom: "1rem" }}>
        <div style={{ width: 44, height: 44, borderRadius: 12, background: "#ed1c2422", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "1.4rem", flexShrink: 0 }}>📺</div>
        <div>
          <div style={{ fontWeight: 700, fontSize: "1rem" }}>Trakt</div>
          <div className="muted" style={{ fontSize: "0.8rem", marginTop: "0.15rem" }}>TV shows & movies watchlist</div>
        </div>
        <span className="badge badge-green" style={{ marginLeft: "auto", fontSize: "0.65rem" }}>OAuth supported</span>
      </div>

      <p className="muted" style={{ fontSize: "0.875rem", lineHeight: 1.6, marginBottom: "1.25rem" }}>
        Connect your Trakt account to import your full watchlist. Uses secure sign-in — no credentials shared.
        Trakt IDs map directly to TMDB, so service availability is detected automatically.
      </p>

      {(state === "idle" || state === "error") && (
        <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
          {isConnected ? (
            <div style={{ display: "flex", gap: "0.75rem" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", color: "var(--green)", fontSize: "0.875rem", fontWeight: 600, flex: 1 }}>
                <span>✓</span> Connected
              </div>
              <button className="btn btn-green" onClick={startSync} style={{ flexShrink: 0 }}>
                Sync watchlist →
              </button>
              <a
                href={`/api/connect/trakt/start?returnTo=${encodeURIComponent("/connect?source=trakt")}`}
                className="btn btn-outline btn-sm"
                style={{ flexShrink: 0 }}
              >
                Reconnect
              </a>
            </div>
          ) : (
            <a
              href={`/api/connect/trakt/start?returnTo=${encodeURIComponent("/connect?source=trakt")}`}
              className="btn btn-green"
              style={{ justifyContent: "center" }}
            >
              Sign in with Trakt →
            </a>
          )}
          {state === "error" && error && (
            <div style={{ color: "var(--red)", fontSize: "0.8rem", lineHeight: 1.5 }}>{error}</div>
          )}
          <div style={{ position: "relative", textAlign: "center" }}>
            <div style={{ height: 1, background: "var(--card-border)" }} />
            <span className="muted" style={{ position: "absolute", top: "50%", left: "50%", transform: "translate(-50%,-50%)", background: "var(--bg)", padding: "0 0.6rem", fontSize: "0.75rem" }}>
              or public profile
            </span>
          </div>
          <TraktUsernameInput />
        </div>
      )}

      {state === "loading" && (
        <div className="muted" style={{ fontSize: "0.875rem", display: "flex", alignItems: "center", gap: "0.5rem" }}>
          <span className="status-dot airing" /> Importing your Trakt watchlist…
        </div>
      )}

      {state === "review" && items.length > 0 && (
        <div>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "0.75rem" }}>
            <div style={{ fontWeight: 600, fontSize: "0.9rem" }}>Found {items.length} title{items.length !== 1 ? "s" : ""}</div>
            <div style={{ display: "flex", gap: "0.5rem" }}>
              <button className="btn btn-ghost btn-sm" onClick={() => setSelected(new Set(items.map((_,i)=>i)))}>All</button>
              <button className="btn btn-ghost btn-sm" onClick={() => setSelected(new Set())}>None</button>
            </div>
          </div>
          <div style={{ maxHeight: 300, overflowY: "auto", display: "flex", flexDirection: "column", gap: "0.4rem", marginBottom: "1rem" }}>
            {items.map((item, i) => {
              const on = selected.has(i);
              return (
                <div key={i} onClick={() => setSelected(s => { const n = new Set(s); n.has(i) ? n.delete(i) : n.add(i); return n; })}
                  style={{ display: "flex", alignItems: "center", gap: "0.75rem", padding: "0.6rem 0.75rem", borderRadius: 10, background: on ? "rgba(34,197,94,.05)" : "rgba(255,255,255,.02)", border: `1px solid ${on ? "rgba(34,197,94,.2)" : "var(--card-border)"}`, cursor: "pointer" }}>
                  <div style={{ width: 16, height: 16, borderRadius: 4, border: on ? "none" : "2px solid var(--card-border)", background: on ? "var(--green)" : "transparent", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                    {on && <svg width="8" height="6" viewBox="0 0 8 6" fill="none"><path d="M1 3L3 5L7 1" stroke="white" strokeWidth="1.5" strokeLinecap="round"/></svg>}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 600, fontSize: "0.85rem", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      {item.name}{item.year && <span className="muted" style={{ fontWeight: 400, marginLeft: "0.4rem" }}>{item.year}</span>}
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: "0.35rem", flexShrink: 0 }}>
                    <span className="badge badge-muted" style={{ fontSize: "0.65rem" }}>{item.type}</span>
                    <ServiceBadge serviceKey={item.service} />
                  </div>
                </div>
              );
            })}
          </div>
          <div style={{ display: "flex", gap: "0.6rem" }}>
            <button className="btn btn-green" onClick={handleConfirm} disabled={selected.size === 0} style={{ opacity: selected.size === 0 ? 0.4 : 1 }}>
              Add {selected.size} to watchlist →
            </button>
            <button className="btn btn-ghost" onClick={reset}>Cancel</button>
          </div>
        </div>
      )}

      {state === "confirming" && (
        <div className="muted" style={{ fontSize: "0.875rem", display: "flex", alignItems: "center", gap: "0.5rem" }}>
          <span className="status-dot airing" /> Adding to watchlist & updating your plan…
        </div>
      )}

      {state === "done" && (
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "1rem" }}>
          <div>
            <div style={{ color: "var(--green)", fontWeight: 700 }}>✓ {doneCount} title{doneCount !== 1 ? "s" : ""} added · plan updated</div>
            <div className="muted" style={{ fontSize: "0.8rem", marginTop: "0.2rem" }}>Your rotation plan has been recalculated.</div>
          </div>
          <div style={{ display: "flex", gap: "0.5rem" }}>
            <a href="/dashboard" className="btn btn-green btn-sm">View plan →</a>
            <button className="btn btn-ghost btn-sm" onClick={reset}>Import more</button>
          </div>
        </div>
      )}
    </div>
  );
}

function TraktUsernameInput() {
  const [username, setUsername] = useState("");
  const [state, setState] = useState<"idle" | "loading" | "done" | "error">("idle");
  const [error, setError] = useState("");
  const [count, setCount] = useState(0);

  const handleImport = async () => {
    if (!username.trim()) return;
    setState("loading");
    try {
      const res = await fetch("/api/connect/trakt/watchlist", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: username.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Import failed");
      if (!data.items?.length) throw new Error("No watchlist items found on this Trakt profile.");
      // Bulk add
      const addRes = await fetch("/api/watchlist/bulk", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items: data.items }),
      });
      const addData = await addRes.json();
      setCount(addData.added ?? data.items.length);
      setState("done");
      await mutate("/api/watchlist");
      await mutate("/api/plan");
      await mutate("/api/savings");
    } catch (err: any) {
      setError(err.message);
      setState("error");
    }
  };

  if (state === "done") return (
    <div style={{ color: "var(--green)", fontSize: "0.85rem", fontWeight: 600 }}>✓ {count} titles imported from public profile</div>
  );

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "0.4rem" }}>
      <div style={{ display: "flex", gap: "0.5rem" }}>
        <input className="input" placeholder="Public Trakt username" value={username}
          onChange={(e) => { setUsername(e.target.value); if (state === "error") setState("idle"); }}
          onKeyDown={(e) => e.key === "Enter" && handleImport()} />
        <button className="btn btn-outline btn-sm" onClick={handleImport} disabled={!username.trim() || state === "loading"} style={{ flexShrink: 0 }}>
          {state === "loading" ? "…" : "Import"}
        </button>
      </div>
      {state === "error" && <div style={{ color: "var(--red)", fontSize: "0.78rem" }}>{error}</div>}
    </div>
  );
}

function ConnectInner() {
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState("");
  const [addedSlugs, setAddedSlugs] = useState<Set<number>>(new Set());

  const handleSearch = async () => {
    if (!searchQuery.trim()) return;
    setSearchLoading(true);
    setSearchError("");
    setSearchResults([]);

    try {
      const res = await fetch(`/api/catalog/search?q=${encodeURIComponent(searchQuery.trim())}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Search failed");
      setSearchResults(data);
    } catch (err: any) {
      setSearchError(err.message);
    } finally {
      setSearchLoading(false);
    }
  };

  const handleAddTitle = async (result: any, priority: string) => {
    const res = await fetch("/api/watchlist/bulk", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        items: [
          {
            name: result.name,
            type: result.type,
            tmdbId: result.tmdbId,
            service: result.provider?.service ?? null,
            planTier: result.provider?.planTier ?? "STANDARD",
            status: "COMPLETE",
            priority,
          },
        ],
      }),
    });
    if (res.ok) {
      setAddedSlugs((s) => new Set([...s, result.tmdbId]));
      await mutate("/api/watchlist");
      await mutate("/api/plan");
    }
  };

  return (
    <main style={{ maxWidth: 900, margin: "0 auto", padding: "2.5rem 1.5rem 5rem" }}>

      <div style={{ marginBottom: "2.5rem" }}>
        <h1 style={{ fontSize: "1.75rem", fontWeight: 800, letterSpacing: "-0.5px" }}>
          Connect & Import
        </h1>
        <p className="muted" style={{ marginTop: "0.4rem", lineHeight: 1.6 }}>
          Pull in your existing watchlists. StreamSense uses TMDB's Watch Providers API
          (the same data JustWatch uses) to find which service streams each title,
          then rebuilds your rotation plan automatically.
        </p>
      </div>

      {/* ── Title search ─────────────────────────────────────────── */}
      <section style={{ marginBottom: "3rem" }}>
        <h2 className="section-title" style={{ marginBottom: "1rem" }}>
          Search any title
        </h2>
        <div
          className="card"
          style={{ padding: "1.5rem" }}
        >
          <div style={{ display: "flex", gap: "0.6rem", marginBottom: "0.5rem" }}>
            <input
              className="input"
              placeholder="Search shows and movies… e.g. The Bear, Dune, Succession"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSearch()}
            />
            <button
              className="btn btn-blue"
              onClick={handleSearch}
              disabled={!searchQuery.trim() || searchLoading}
              style={{ flexShrink: 0, opacity: !searchQuery.trim() ? 0.4 : 1 }}
            >
              {searchLoading ? "…" : "Search"}
            </button>
          </div>

          {searchError && (
            <div style={{ color: "var(--amber)", fontSize: "0.8rem", marginBottom: "0.75rem" }}>
              {searchError.includes("not configured") ? (
                <>
                  TMDB API key not set.{" "}
                  <a
                    href="https://www.themoviedb.org/settings/api"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="link"
                  >
                    Get a free key →
                  </a>{" "}
                  then add it to your <code>.env</code> as{" "}
                  <code>TMDB_API_KEY=your_key</code>.
                </>
              ) : (
                searchError
              )}
            </div>
          )}

          {searchResults.length > 0 && (
            <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem", marginTop: "0.75rem" }}>
              {searchResults.map((r: any) => {
                const added = addedSlugs.has(r.tmdbId);
                return (
                  <div
                    key={r.tmdbId}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "0.75rem",
                      padding: "0.75rem",
                      borderRadius: 10,
                      background: "rgba(255,255,255,.025)",
                      border: "1px solid var(--card-border)",
                    }}
                  >
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontWeight: 600, fontSize: "0.9rem" }}>
                        {r.name}
                        <span className="muted" style={{ fontWeight: 400, marginLeft: "0.4rem", fontSize: "0.8rem" }}>
                          {r.year}
                        </span>
                      </div>
                      <div style={{ display: "flex", gap: "0.4rem", marginTop: "0.3rem", flexWrap: "wrap" }}>
                        <span className="badge badge-muted" style={{ fontSize: "0.65rem" }}>
                          {r.type}
                        </span>
                        {r.provider ? (
                          <ServiceBadge serviceKey={r.provider.service} />
                        ) : (
                          <span className="badge badge-muted" style={{ fontSize: "0.65rem" }}>
                            Not on a subscription service
                          </span>
                        )}
                      </div>
                    </div>

                    {added ? (
                      <span style={{ color: "var(--green)", fontSize: "0.8rem", fontWeight: 600 }}>
                        ✓ Added
                      </span>
                    ) : (
                      <div style={{ display: "flex", gap: "0.4rem", flexShrink: 0 }}>
                        <button
                          className="btn btn-sm"
                          style={{
                            background: "rgba(239,68,68,.15)",
                            color: "#f87171",
                            border: "1px solid rgba(239,68,68,.2)",
                          }}
                          onClick={() => handleAddTitle(r, "MUST_NOW")}
                        >
                          Must watch
                        </button>
                        <button
                          className="btn btn-outline btn-sm"
                          onClick={() => handleAddTitle(r, "CAN_WAIT")}
                        >
                          Can wait
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* ── Import cards ─────────────────────────────────────────── */}
      <section style={{ marginBottom: "3rem" }}>
        <h2 className="section-title" style={{ marginBottom: "1rem" }}>
          Import your lists
        </h2>

        <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
          <TraktConnectCard />

          <ImportCard
            id="letterboxd"
            icon="🎬"
            name="Letterboxd"
            tagline="Movie watchlist & diary"
            description="Import your Letterboxd watchlist or diary. StreamSense searches TMDB to find which streaming service has each film — great for seeing which movies are available to watch this month."
            inputLabel="Letterboxd username"
            inputPlaceholder="your-letterboxd-username"
            endpoint="/api/connect/letterboxd"
            note="Requires a public Letterboxd profile"
          />
        </div>
      </section>

      {/* ── Coming soon ──────────────────────────────────────────── */}
      <section style={{ marginBottom: "3rem" }}>
        <h2 className="section-title" style={{ marginBottom: "1rem" }}>
          More integrations coming
        </h2>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))",
            gap: "0.75rem",
          }}
        >
          {[
            { name: "IMDb", icon: "⭐", desc: "Import IMDb watchlists" },
            { name: "Serialized", icon: "📱", desc: "TV show tracker" },
            { name: "Reelgood", icon: "🎞", desc: "Cross-service lists" },
            { name: "JustWatch", icon: "🔍", desc: "Powered by TMDB under the hood" },
          ].map((s) => (
            <div
              key={s.name}
              className="card"
              style={{ padding: "1.25rem", opacity: 0.5 }}
            >
              <div style={{ fontSize: "1.5rem", marginBottom: "0.5rem" }}>{s.icon}</div>
              <div style={{ fontWeight: 700, marginBottom: "0.25rem" }}>{s.name}</div>
              <div className="muted" style={{ fontSize: "0.78rem" }}>{s.desc}</div>
              <div className="badge badge-muted" style={{ marginTop: "0.75rem", display: "inline-flex" }}>
                Coming soon
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ── TMDB setup instructions ──────────────────────────────── */}
      <section>
        <h2 className="section-title" style={{ marginBottom: "1rem" }}>
          How availability data works
        </h2>
        <div className="card" style={{ padding: "1.5rem" }}>
          <div style={{ display: "flex", gap: "1rem", alignItems: "flex-start" }}>
            <div
              style={{
                width: 44,
                height: 44,
                borderRadius: 12,
                background: "rgba(59,130,246,.12)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "1.3rem",
                flexShrink: 0,
              }}
            >
              🗄
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 700, marginBottom: "0.4rem" }}>TMDB Watch Providers API</div>
              <p className="muted" style={{ fontSize: "0.875rem", lineHeight: 1.65, marginBottom: "1rem" }}>
                StreamSense uses{" "}
                <a href="https://www.themoviedb.org" target="_blank" rel="noopener noreferrer" className="link">
                  TMDB's
                </a>{" "}
                free Watch Providers endpoint — the same data that powers JustWatch and Reelgood — to find which
                subscription service streams any title in the US. This keeps availability data accurate
                without paying for a commercial data licence.
              </p>

              <div
                style={{
                  background: "rgba(255,255,255,.03)",
                  borderRadius: 10,
                  padding: "1rem 1.25rem",
                  border: "1px solid var(--card-border)",
                  fontFamily: "var(--font-geist-mono, monospace)",
                  fontSize: "0.8rem",
                }}
              >
                <div className="muted" style={{ marginBottom: "0.5rem" }}>
                  # Add to your .env file:
                </div>
                <div>TMDB_API_KEY=your_key_here</div>
              </div>

              <div style={{ marginTop: "1rem" }}>
                <a
                  href="https://www.themoviedb.org/settings/api"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-blue btn-sm"
                >
                  Get free TMDB API key →
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div style={{ marginTop: "2.5rem" }}>
        <a href="/dashboard" className="link" style={{ fontSize: "0.875rem" }}>
          ← Back to dashboard
        </a>
      </div>
    </main>
  );
}

export default function ConnectPage() {
  return (
    <Suspense fallback={<div style={{ minHeight: "100vh" }} />}>
      <ConnectInner />
    </Suspense>
  );
}
