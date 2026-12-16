"use client";

import { useState, useEffect, useCallback, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import { fetchTraktWatchlistFromBrowser } from "@/lib/trakt-browser";

type ImportedTitle = {
  id: string;
  name: string;
  year: string;
  type: "SHOW" | "MOVIE";
  tmdbId: number | null;
  service: string | null;
  planTier: string;
  status: string;
  priority: "MUST_NOW" | "CAN_WAIT" | "SOMEDAY";
  source: string;
  selected: boolean;
};

const PRIORITY_CONFIG = {
  MUST_NOW: { label: "Must watch", color: "var(--red)" },
  CAN_WAIT: { label: "Can wait", color: "var(--amber)" },
  SOMEDAY: { label: "Someday", color: "var(--muted)" },
} as const;

function PriorityPicker({
  value,
  onChange,
}: {
  value: "MUST_NOW" | "CAN_WAIT" | "SOMEDAY";
  onChange: (v: "MUST_NOW" | "CAN_WAIT" | "SOMEDAY") => void;
}) {
  return (
    <div style={{ display: "flex", gap: 4 }}>
      {(Object.entries(PRIORITY_CONFIG) as [keyof typeof PRIORITY_CONFIG, (typeof PRIORITY_CONFIG)[keyof typeof PRIORITY_CONFIG]][]).map(
        ([key, cfg]) => {
          const active = key === value;
          return (
            <button
              key={key}
              onClick={() => onChange(key)}
              style={{
                padding: "3px 9px",
                borderRadius: 6,
                border: `1px solid ${active ? cfg.color : "transparent"}`,
                background: active ? `color-mix(in srgb, ${cfg.color} 15%, transparent)` : "transparent",
                color: active ? cfg.color : "var(--muted-2)",
                fontSize: 11,
                fontWeight: active ? 600 : 400,
                cursor: "pointer",
                transition: "all 0.15s",
                whiteSpace: "nowrap",
              }}
            >
              {cfg.label}
            </button>
          );
        }
      )}
    </div>
  );
}

function OnboardingInner() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [step, setStep] = useState(1);

  const [titles, setTitles] = useState<ImportedTitle[]>([]);
  const [importLoading, setImportLoading] = useState(false);
  const [importError, setImportError] = useState("");
  const [activeImport, setActiveImport] = useState<string | null>(null);

  const [traktConnected, setTraktConnected] = useState(false);
  const [lbUser, setLbUser] = useState("");

  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [searching, setSearching] = useState(false);

  const [maxServices, setMaxServices] = useState(2);
  const [submitting, setSubmitting] = useState(false);

  const addTitles = useCallback((incoming: any[], source: string) => {
    setTitles((prev) => {
      const existing = new Set(prev.map((t) => `${t.name}:::${t.year}`));
      const fresh = incoming
        .filter((t) => t?.name && !existing.has(`${t.name}:::${t.year}`))
        .map((t) => ({
          ...t,
          id: `${t.name}-${t.year}-${source}-${Math.random().toString(36).slice(2)}`,
          selected: true,
          priority: (t.priority as ImportedTitle["priority"]) ?? "CAN_WAIT",
          source,
        }));
      return [...prev, ...fresh];
    });
  }, []);

  // Handle OAuth return from Trakt
  useEffect(() => {
    const source = searchParams.get("source");
    const traktError = searchParams.get("trakt_error");

    if (traktError) {
      let msg = "Trakt connection failed.";
      if (traktError === "token_failed") {
        const detail = searchParams.get("trakt_detail");
        msg = detail
          ? `Trakt token exchange failed — ${decodeURIComponent(detail)}`
          : "Trakt token exchange failed. Make sure the redirect URI in your Trakt app settings matches exactly: http://localhost:3000/api/connect/trakt/callback";
      } else if (traktError === "bad_state") {
        msg = "OAuth session expired. Please try connecting again.";
      } else if (traktError === "network") {
        msg = "Could not reach Trakt. Check your connection and try again.";
      }
      setImportError(msg);
      return;
    }

    if (source === "trakt") {
      setTraktConnected(true);
      setImportLoading(true);
      setActiveImport("trakt");
      setImportError("");
      fetchTraktWatchlistFromBrowser()
        .then((items) => {
          if (items.length === 0) {
            setImportError("No watchlist items found on your Trakt account.");
          } else {
            addTitles(items, "trakt");
          }
        })
        .catch((err: Error) => setImportError(err.message))
        .finally(() => {
          setImportLoading(false);
          setActiveImport(null);
        });
    }
  }, [searchParams, addTitles]);

  async function importLetterboxd() {
    if (!lbUser.trim()) return;
    setImportLoading(true);
    setActiveImport("letterboxd");
    setImportError("");
    try {
      const r = await fetch("/api/connect/letterboxd", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: lbUser.trim() }),
      });
      const data = await r.json();
      if (data.error) {
        setImportError(data.error);
      } else if (data.items?.length) {
        addTitles(data.items, "letterboxd");
        setLbUser("");
      } else {
        setImportError("No items found in this Letterboxd watchlist.");
      }
    } catch {
      setImportError("Failed to connect to Letterboxd.");
    }
    setImportLoading(false);
    setActiveImport(null);
  }

  async function doSearch() {
    if (!searchQuery.trim()) return;
    setSearching(true);
    try {
      const r = await fetch(`/api/catalog/search?q=${encodeURIComponent(searchQuery.trim())}`);
      if (r.status === 503) {
        setSearchResults([{ noTmdb: true }]);
      } else {
        const data = await r.json();
        setSearchResults(Array.isArray(data) ? data : []);
      }
    } catch {
      setSearchResults([]);
    }
    setSearching(false);
  }

  function addFromSearch(item: any) {
    addTitles(
      [
        {
          name: item.name,
          year: item.year ?? "",
          type: item.type ?? "SHOW",
          tmdbId: item.tmdbId ?? null,
          service: item.service ?? null,
          planTier: item.planTier ?? "STANDARD",
          status: "COMPLETE",
          priority: "CAN_WAIT",
          source: "search",
        },
      ],
      "search"
    );
    setSearchResults([]);
    setSearchQuery("");
  }

  async function buildPlan() {
    setSubmitting(true);
    try {
      const selected = titles.filter((t) => t.selected);
      if (selected.length > 0) {
        await fetch("/api/watchlist/bulk", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            items: selected.map((t) => ({
              name: t.name,
              type: t.type,
              tmdbId: t.tmdbId,
              service: t.service,
              planTier: t.planTier,
              status: t.status,
              priority: t.priority,
            })),
          }),
        });
      }
      router.push("/dashboard?onboarded=1");
    } catch {
      setSubmitting(false);
    }
  }

  const selectedCount = titles.filter((t) => t.selected).length;

  const sourceCount: Record<string, number> = {};
  for (const t of titles) {
    sourceCount[t.source] = (sourceCount[t.source] ?? 0) + 1;
  }

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        padding: "80px 20px 60px",
      }}
    >
      {/* Progress */}
      <div style={{ display: "flex", gap: 8, marginBottom: 48 }}>
        {[1, 2, 3].map((n) => (
          <div
            key={n}
            onClick={() => n < step && setStep(n)}
            style={{
              width: n === step ? 28 : 8,
              height: 8,
              borderRadius: 4,
              background: n <= step ? "var(--green)" : "rgba(255,255,255,0.1)",
              cursor: n < step ? "pointer" : "default",
              transition: "all 0.3s",
            }}
          />
        ))}
      </div>

      <div style={{ width: "100%", maxWidth: 600 }}>
        {/* ─── STEP 1: Import ───────────────────────────────────────── */}
        {step === 1 && (
          <>
            <h1 style={{ fontSize: 30, fontWeight: 700, marginBottom: 8, letterSpacing: "-0.5px" }}>
              What do you want to watch?
            </h1>
            <p style={{ color: "var(--muted)", marginBottom: 32, fontSize: 15, lineHeight: 1.6 }}>
              Import from your favorite tracking apps so StreamSense can build a real plan around{" "}
              <em>your</em> shows — not a demo list.
            </p>

            {importError && (
              <div
                style={{
                  background: "var(--red-dim)",
                  border: "1px solid rgba(239,68,68,0.3)",
                  borderRadius: 10,
                  padding: "12px 16px",
                  marginBottom: 20,
                  fontSize: 14,
                  color: "#fca5a5",
                  lineHeight: 1.5,
                }}
              >
                {importError}
              </div>
            )}

            {/* Trakt */}
            <div className="card" style={{ padding: "18px 20px", marginBottom: 10 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                <div
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: 10,
                    background: "#ed1c24",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontWeight: 800,
                    fontSize: 16,
                    color: "#fff",
                    flexShrink: 0,
                    letterSpacing: -1,
                  }}
                >
                  T
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 600, fontSize: 15 }}>Trakt</div>
                  <div style={{ fontSize: 12, color: "var(--muted)" }}>
                    {traktConnected
                      ? importLoading
                        ? "Importing your watchlist…"
                        : `Connected · ${sourceCount.trakt ?? 0} titles imported`
                      : "Sign in to import your full watchlist"}
                  </div>
                </div>
                {traktConnected ? (
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 6,
                      color: "var(--green)",
                      fontSize: 13,
                      fontWeight: 600,
                    }}
                  >
                    {importLoading && activeImport === "trakt" ? (
                      <span style={{ color: "var(--muted)" }}>…</span>
                    ) : (
                      <>
                        <span>✓</span> Connected
                      </>
                    )}
                  </div>
                ) : (
                  <a
                    href="/api/connect/trakt/start?returnTo=/onboarding%3Fsource%3Dtrakt"
                    className="btn btn-outline btn-sm"
                  >
                    Connect Trakt
                  </a>
                )}
              </div>
            </div>

            {/* Letterboxd */}
            <div className="card" style={{ padding: "18px 20px", marginBottom: 10 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 14 }}>
                <div
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: 10,
                    background: "#00e054",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontWeight: 800,
                    fontSize: 16,
                    color: "#000",
                    flexShrink: 0,
                  }}
                >
                  Lb
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 600, fontSize: 15 }}>Letterboxd</div>
                  <div style={{ fontSize: 12, color: "var(--muted)" }}>
                    {sourceCount.letterboxd
                      ? `${sourceCount.letterboxd} films imported`
                      : "Import your watchlist or diary"}
                  </div>
                </div>
              </div>
              <div style={{ display: "flex", gap: 8 }}>
                <input
                  className="input"
                  placeholder="Letterboxd username"
                  value={lbUser}
                  onChange={(e) => setLbUser(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && importLetterboxd()}
                  style={{ flex: 1 }}
                />
                <button
                  className="btn btn-outline btn-sm"
                  onClick={importLetterboxd}
                  disabled={!lbUser.trim() || (importLoading && activeImport === "letterboxd")}
                  style={{ flexShrink: 0 }}
                >
                  {importLoading && activeImport === "letterboxd" ? "Importing…" : "Import"}
                </button>
              </div>
            </div>

            {/* Manual search */}
            <div className="card" style={{ padding: "18px 20px", marginBottom: 24 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 14 }}>
                <div
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: 10,
                    background: "var(--bg-3)",
                    border: "1px solid var(--card-border)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: 20,
                    flexShrink: 0,
                  }}
                >
                  🔍
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 600, fontSize: 15 }}>Search titles</div>
                  <div style={{ fontSize: 12, color: "var(--muted)" }}>Add specific shows or movies manually</div>
                </div>
              </div>
              <div style={{ display: "flex", gap: 8 }}>
                <input
                  className="input"
                  placeholder="e.g. Severance, The Bear, Dune…"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && doSearch()}
                  style={{ flex: 1 }}
                />
                <button
                  className="btn btn-outline btn-sm"
                  onClick={doSearch}
                  disabled={!searchQuery.trim() || searching}
                  style={{ flexShrink: 0 }}
                >
                  {searching ? "…" : "Search"}
                </button>
              </div>

              {searchResults.length > 0 && (
                <div style={{ marginTop: 10, borderTop: "1px solid var(--card-border)", paddingTop: 10 }}>
                  {searchResults[0]?.noTmdb ? (
                    <p style={{ fontSize: 13, color: "var(--muted)", lineHeight: 1.5 }}>
                      Search requires a TMDB API key. Add{" "}
                      <code
                        style={{
                          background: "var(--bg-3)",
                          padding: "1px 5px",
                          borderRadius: 4,
                          fontSize: 12,
                        }}
                      >
                        NEXT_PUBLIC_TMDB_API_KEY
                      </code>{" "}
                      to your .env file.
                    </p>
                  ) : (
                    searchResults.slice(0, 6).map((item: any, i: number) => {
                      const alreadyAdded = titles.some(
                        (t) => t.name === item.name && t.year === item.year
                      );
                      return (
                        <div
                          key={i}
                          onClick={() => !alreadyAdded && addFromSearch(item)}
                          style={{
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "space-between",
                            padding: "9px 6px",
                            cursor: alreadyAdded ? "default" : "pointer",
                            borderRadius: 8,
                            opacity: alreadyAdded ? 0.5 : 1,
                            transition: "background 0.1s",
                          }}
                          onMouseOver={(e) => {
                            if (!alreadyAdded)
                              e.currentTarget.style.background = "rgba(255,255,255,0.04)";
                          }}
                          onMouseOut={(e) => {
                            e.currentTarget.style.background = "transparent";
                          }}
                        >
                          <div>
                            <span style={{ fontWeight: 500, fontSize: 14 }}>{item.name}</span>
                            <span style={{ color: "var(--muted)", fontSize: 12, marginLeft: 8 }}>
                              {item.year} · {item.type}
                            </span>
                          </div>
                          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                            {item.service && (
                              <span
                                style={{
                                  fontSize: 11,
                                  background: "var(--bg-3)",
                                  padding: "2px 7px",
                                  borderRadius: 4,
                                  color: "var(--muted)",
                                }}
                              >
                                {item.service}
                              </span>
                            )}
                            <span
                              style={{
                                color: alreadyAdded ? "var(--muted)" : "var(--green)",
                                fontSize: 20,
                                lineHeight: 1,
                              }}
                            >
                              {alreadyAdded ? "✓" : "+"}
                            </span>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              )}
            </div>

            {/* Titles preview */}
            {titles.length > 0 && (
              <div style={{ marginBottom: 28 }}>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    marginBottom: 10,
                  }}
                >
                  <div style={{ fontSize: 12, fontWeight: 600, color: "var(--muted)", letterSpacing: "0.5px" }}>
                    {titles.length} TITLE{titles.length !== 1 ? "S" : ""} READY
                  </div>
                  <button className="btn btn-ghost btn-sm" onClick={() => setTitles([])}>
                    Clear
                  </button>
                </div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                  {titles.slice(0, 15).map((t) => (
                    <div
                      key={t.id}
                      style={{
                        background: "var(--bg-3)",
                        border: "1px solid var(--card-border)",
                        borderRadius: 8,
                        padding: "4px 10px",
                        fontSize: 13,
                        display: "flex",
                        alignItems: "center",
                        gap: 4,
                      }}
                    >
                      <span>{t.name}</span>
                      {t.year && (
                        <span style={{ color: "var(--muted-2)", fontSize: 11 }}>{t.year}</span>
                      )}
                    </div>
                  ))}
                  {titles.length > 15 && (
                    <div
                      style={{
                        background: "var(--bg-3)",
                        border: "1px solid var(--card-border)",
                        borderRadius: 8,
                        padding: "4px 10px",
                        fontSize: 13,
                        color: "var(--muted)",
                      }}
                    >
                      +{titles.length - 15} more
                    </div>
                  )}
                </div>
              </div>
            )}

            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <Link href="/dashboard" className="btn btn-ghost btn-sm">
                Skip for now
              </Link>
              <button
                className="btn btn-green"
                onClick={() => (titles.length > 0 ? setStep(2) : router.push("/dashboard"))}
                disabled={importLoading}
              >
                {titles.length > 0 ? `Review ${titles.length} titles →` : "Skip to dashboard →"}
              </button>
            </div>
          </>
        )}

        {/* ─── STEP 2: Review & prioritize ─────────────────────────── */}
        {step === 2 && (
          <>
            <h1 style={{ fontSize: 30, fontWeight: 700, marginBottom: 8, letterSpacing: "-0.5px" }}>
              Set your priorities
            </h1>
            <p style={{ color: "var(--muted)", marginBottom: 24, fontSize: 15, lineHeight: 1.6 }}>
              Mark what you're most excited about — StreamSense will schedule those first. Uncheck
              anything you don't want in your plan.
            </p>

            <div style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: 32 }}>
              {titles.map((t) => (
                <div
                  key={t.id}
                  className="card"
                  style={{
                    padding: "14px 16px",
                    display: "flex",
                    alignItems: "center",
                    gap: 12,
                    opacity: t.selected ? 1 : 0.4,
                    transition: "opacity 0.15s",
                  }}
                >
                  <input
                    type="checkbox"
                    checked={t.selected}
                    onChange={(e) =>
                      setTitles((prev) =>
                        prev.map((x) =>
                          x.id === t.id ? { ...x, selected: e.target.checked } : x
                        )
                      )
                    }
                    style={{ width: 15, height: 15, accentColor: "var(--green)", flexShrink: 0, cursor: "pointer" }}
                  />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div
                      style={{
                        fontWeight: 500,
                        fontSize: 14,
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {t.name}
                      {t.year && (
                        <span style={{ color: "var(--muted)", fontWeight: 400, marginLeft: 6, fontSize: 12 }}>
                          {t.year}
                        </span>
                      )}
                    </div>
                    <div style={{ fontSize: 11, color: "var(--muted-2)", marginTop: 1 }}>
                      {t.type}
                      {t.service && ` · ${t.service}`}
                      {" · via "}
                      {t.source}
                    </div>
                  </div>
                  {t.selected && (
                    <PriorityPicker
                      value={t.priority}
                      onChange={(v) =>
                        setTitles((prev) =>
                          prev.map((x) => (x.id === t.id ? { ...x, priority: v } : x))
                        )
                      }
                    />
                  )}
                </div>
              ))}
            </div>

            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <button className="btn btn-ghost" onClick={() => setStep(1)}>
                ← Back
              </button>
              <button className="btn btn-green" onClick={() => setStep(3)}>
                Continue with {selectedCount} title{selectedCount !== 1 ? "s" : ""} →
              </button>
            </div>
          </>
        )}

        {/* ─── STEP 3: Preferences + Build ─────────────────────────── */}
        {step === 3 && (
          <>
            <h1 style={{ fontSize: 30, fontWeight: 700, marginBottom: 8, letterSpacing: "-0.5px" }}>
              One last thing
            </h1>
            <p style={{ color: "var(--muted)", marginBottom: 32, fontSize: 15, lineHeight: 1.6 }}>
              How many streaming services do you want to pay for at once?
            </p>

            <div className="card" style={{ padding: "24px", marginBottom: 32 }}>
              <div style={{ marginBottom: 24 }}>
                <div style={{ fontWeight: 600, marginBottom: 14, fontSize: 15 }}>
                  Max simultaneous services
                </div>
                <div style={{ display: "flex", gap: 10 }}>
                  {[1, 2, 3].map((n) => (
                    <button
                      key={n}
                      onClick={() => setMaxServices(n)}
                      style={{
                        flex: 1,
                        padding: "18px",
                        borderRadius: 12,
                        border: `2px solid ${maxServices === n ? "var(--green)" : "var(--card-border)"}`,
                        background:
                          maxServices === n
                            ? "rgba(34,197,94,0.08)"
                            : "rgba(255,255,255,0.02)",
                        color: maxServices === n ? "var(--green)" : "var(--fg)",
                        fontWeight: maxServices === n ? 700 : 400,
                        fontSize: 24,
                        cursor: "pointer",
                        transition: "all 0.15s",
                      }}
                    >
                      {n}
                    </button>
                  ))}
                </div>
                <p style={{ fontSize: 13, color: "var(--muted)", marginTop: 10, lineHeight: 1.5 }}>
                  {maxServices === 1 &&
                    "Maximum savings — stream one service at a time and cancel between."}
                  {maxServices === 2 &&
                    "Best balance — always have something on while keeping costs low."}
                  {maxServices === 3 &&
                    "More flexibility, slightly higher monthly cost but nothing slips through."}
                </p>
              </div>

              <div style={{ borderTop: "1px solid var(--card-border)", paddingTop: 20, display: "flex", flexDirection: "column", gap: 8 }}>
                <div
                  style={{ display: "flex", justifyContent: "space-between", fontSize: 14 }}
                >
                  <span style={{ color: "var(--muted)" }}>Titles to schedule</span>
                  <span style={{ fontWeight: 600 }}>{selectedCount}</span>
                </div>
                <div
                  style={{ display: "flex", justifyContent: "space-between", fontSize: 14 }}
                >
                  <span style={{ color: "var(--muted)" }}>Max services at once</span>
                  <span style={{ fontWeight: 600 }}>{maxServices}</span>
                </div>
              </div>
            </div>

            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <button className="btn btn-ghost" onClick={() => setStep(2)}>
                ← Back
              </button>
              <button
                className="btn btn-green btn-lg"
                onClick={buildPlan}
                disabled={submitting}
              >
                {submitting ? "Building…" : "Build my free plan →"}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default function OnboardingPage() {
  return (
    <Suspense fallback={<div style={{ minHeight: "100vh" }} />}>
      <OnboardingInner />
    </Suspense>
  );
}
