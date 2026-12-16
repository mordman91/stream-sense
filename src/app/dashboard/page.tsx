"use client";
import useSWR, { mutate as globalMutate } from "swr";
import { useState } from "react";
import { SERVICES, getServiceColor, getServiceName, type ServiceKey } from "@/lib/services";
import { fetchTraktNetworkEnrichments } from "@/lib/trakt-browser";

const fetcher = async (u: string) => {
  const r = await fetch(u);
  const data = await r.json().catch(() => null);
  if (!r.ok) throw new Error((data as any)?.error ?? `HTTP ${r.status}`);
  return data;
};

const MONTH_NAMES = [
  "", "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

function formatYearMonth(ym: number): string {
  const y = Math.floor(ym / 100);
  const m = ym % 100;
  return `${MONTH_NAMES[m]} ${y}`;
}

function isCurrentMonth(ym: number): boolean {
  const now = new Date();
  return ym === now.getFullYear() * 100 + (now.getMonth() + 1);
}

function ServiceBadge({ serviceKey, planTier }: { serviceKey: string; planTier?: string }) {
  const color = getServiceColor(serviceKey);
  const name = getServiceName(serviceKey);
  const isPremium = planTier === "PREMIUM";
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: "0.3rem",
        padding: "0.2rem 0.6rem",
        borderRadius: 999,
        fontSize: "0.72rem",
        fontWeight: 700,
        background: color + "22",
        color,
        letterSpacing: "0.2px",
      }}
    >
      {name}
      {isPremium && <span style={{ opacity: 0.7, fontWeight: 400 }}>Premium</span>}
    </span>
  );
}

function PriorityBadge({ priority }: { priority: string }) {
  if (priority === "MUST_NOW") return <span className="badge priority-must">Must watch</span>;
  if (priority === "CAN_WAIT") return <span className="badge priority-can">Can wait</span>;
  return <span className="badge priority-some">Someday</span>;
}

function StatusBadge({ status, cadence }: { status: string; cadence?: string }) {
  if (status === "AIRING") {
    return (
      <span className="badge badge-green" style={{ fontSize: "0.68rem" }}>
        <span className="status-dot airing" />
        Airing weekly
      </span>
    );
  }
  if (status === "COMPLETE") {
    return (
      <span className="badge badge-blue" style={{ fontSize: "0.68rem" }}>
        Available now
      </span>
    );
  }
  return (
    <span className="badge badge-amber" style={{ fontSize: "0.68rem" }}>
      Coming soon
    </span>
  );
}

function SkeletonCard({ height = 80 }: { height?: number }) {
  return <div className="skeleton" style={{ height, borderRadius: 12 }} />;
}

export default function Dashboard() {
  const [enriching, setEnriching] = useState(false);
  const [enrichMsg, setEnrichMsg] = useState<string | null>(null);

  const { data: savingsRaw, isLoading: savingsLoading } = useSWR("/api/savings", fetcher);
  const { data: subsRaw, isLoading: subsLoading } = useSWR("/api/subscriptions", fetcher);
  const { data: planRaw, isLoading: planLoading } = useSWR("/api/plan", fetcher);
  const { data: watchlistRaw, isLoading: wlLoading } = useSWR("/api/watchlist", fetcher);
  const { data: tonightRaw } = useSWR("/api/upnext", fetcher);

  async function runTraktEnrich() {
    setEnriching(true);
    setEnrichMsg(null);
    try {
      const enrichments = await fetchTraktNetworkEnrichments();
      if (enrichments.length === 0) {
        setEnrichMsg("No shows with recognized networks found in your Trakt watchlist.");
        return;
      }
      const res = await fetch("/api/connect/trakt/enrich", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ enrichments }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Enrich failed");
      setEnrichMsg(`Updated ${data.updated} title${data.updated !== 1 ? "s" : ""} with streaming service data.`);
      await globalMutate("/api/watchlist");
      await globalMutate("/api/plan");
      await globalMutate("/api/savings");
    } catch (err: any) {
      setEnrichMsg(`Error: ${err.message}`);
    } finally {
      setEnriching(false);
    }
  }

  const savings = savingsRaw ?? {};
  const subs: any[] = Array.isArray(subsRaw) ? subsRaw : [];
  const plan: any[] = Array.isArray(planRaw) ? planRaw : [];
  const watchlist: any[] = Array.isArray(watchlistRaw) ? watchlistRaw : [];
  const tonight: any[] = Array.isArray(tonightRaw) ? tonightRaw : [];

  const activeSubs = subs.filter((s) => s.status === "ACTIVE");
  const totalCurrentCents = savings.current ?? activeSubs.reduce((sum: number, s: any) => sum + s.monthlyPrice, 0);
  const optimizedCents = savings.optimized ?? 0;
  const monthlyDiff = totalCurrentCents - optimizedCents;
  const annualDiff = monthlyDiff * 12;

  const unknownServiceCount = watchlist.filter((i: any) => !i.title?.service || i.title.service === "UNKNOWN").length;
  const tmdbMissing = unknownServiceCount > 0;

  // Find the action for the current/first month
  const now = new Date();
  const currentYM = now.getFullYear() * 100 + (now.getMonth() + 1);
  const currentMonthPlan = plan.find((m) => m.yearMonth === currentYM) ?? plan[0];
  const thisAction = currentMonthPlan ? currentMonthPlan.action : null;
  const cancels = thisAction?.cancel ?? [];
  const subscribes = thisAction?.subscribe ?? [];
  const hasActions = cancels.length > 0 || subscribes.length > 0;

  const SERVICE_LINKS: Record<string, { manage: string; subscribe: string }> = {
    NETFLIX: { manage: "https://www.netflix.com/YourAccount", subscribe: "https://www.netflix.com/signup" },
    DISNEY: { manage: "https://www.disneyplus.com/account", subscribe: "https://www.disneyplus.com/sign-up" },
    HULU: { manage: "https://secure.hulu.com/account", subscribe: "https://signup.hulu.com/plans" },
    PRIME: { manage: "https://www.amazon.com/your-account", subscribe: "https://www.primevideo.com/" },
    MAX: { manage: "https://www.max.com/account", subscribe: "https://www.max.com" },
    APPLETV: { manage: "https://tv.apple.com/account/subscriptions", subscribe: "https://tv.apple.com" },
    PEACOCK: { manage: "https://www.peacocktv.com/account", subscribe: "https://www.peacocktv.com/start" },
    PARAMOUNT: { manage: "https://www.paramountplus.com/account/", subscribe: "https://www.paramountplus.com/" },
  };

  return (
    <main style={{ maxWidth: 1200, margin: "0 auto", padding: "2rem 1.5rem 5rem" }}>

      {/* ── Connect prompt ───────────────────────────────────────────── */}
      <section style={{ marginBottom: "1.5rem" }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "1rem",
            padding: "0.9rem 1.25rem",
            borderRadius: 12,
            background: "rgba(59,130,246,.06)",
            border: "1px solid rgba(59,130,246,.15)",
            flexWrap: "wrap",
          }}
        >
          <div style={{ fontSize: "0.875rem" }}>
            <span style={{ fontWeight: 600 }}>Import your lists</span>
            <span className="muted" style={{ marginLeft: "0.5rem" }}>
              — pull from Trakt, Letterboxd, or search any title to add it
            </span>
          </div>
          <a href="/connect" className="btn btn-blue btn-sm" style={{ flexShrink: 0 }}>
            Connect & Import →
          </a>
        </div>
      </section>

      {/* ── Streaming data missing / enrichment ─────────────────────── */}
      {(!wlLoading && tmdbMissing) || enrichMsg ? (
        <section style={{ marginBottom: "1.5rem" }}>
          <div style={{
            display: "flex", alignItems: "flex-start", gap: "1rem",
            padding: "1rem 1.25rem", borderRadius: 12,
            background: enrichMsg && !enrichMsg.startsWith("Error") && !tmdbMissing
              ? "rgba(34,197,94,.07)"
              : "rgba(245,158,11,.07)",
            border: `1px solid ${enrichMsg && !enrichMsg.startsWith("Error") && !tmdbMissing
              ? "rgba(34,197,94,.2)"
              : "rgba(245,158,11,.2)"}`,
            flexWrap: "wrap",
          }}>
            <div style={{ fontSize: "1.25rem" }}>
              {enrichMsg && !enrichMsg.startsWith("Error") && !tmdbMissing ? "✓" : "⚠️"}
            </div>
            <div style={{ flex: 1 }}>
              {enrichMsg ? (
                <div style={{
                  fontWeight: 500, fontSize: "0.875rem",
                  color: enrichMsg.startsWith("Error") ? "var(--red)" : "var(--green)",
                }}>
                  {enrichMsg}
                </div>
              ) : (
                <>
                  <div style={{ fontWeight: 600, color: "var(--amber)", marginBottom: "0.3rem" }}>
                    {unknownServiceCount} title{unknownServiceCount !== 1 ? "s" : ""} without streaming service detected
                  </div>
                  <div style={{ fontSize: "0.875rem", color: "var(--muted)", lineHeight: 1.6 }}>
                    StreamSense uses your Trakt watchlist's network info to auto-detect streaming services for shows.
                    Movies and shows on Starz/cable may still show as unknown —{" "}
                    <a href="https://www.themoviedb.org/settings/api" target="_blank" rel="noopener noreferrer" style={{ color: "var(--amber)" }}>
                      a free TMDB key
                    </a>{" "}
                    covers those too.
                  </div>
                </>
              )}
            </div>
            {(!enrichMsg || enrichMsg.startsWith("Error")) && tmdbMissing && (
              <button
                onClick={runTraktEnrich}
                disabled={enriching}
                className="btn btn-sm"
                style={{
                  background: "rgba(245,158,11,.15)",
                  color: "var(--amber)",
                  border: "1px solid rgba(245,158,11,.3)",
                  flexShrink: 0,
                  cursor: enriching ? "wait" : "pointer",
                  opacity: enriching ? 0.7 : 1,
                }}
              >
                {enriching ? "Detecting..." : "Auto-detect from Trakt →"}
              </button>
            )}
          </div>
        </section>
      ) : null}

      {/* ── Top: Spend overview ──────────────────────────────────────── */}
      <section style={{ marginBottom: "2rem" }}>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
            gap: "1rem",
          }}
        >
          {/* Current spend */}
          <div className="card" style={{ padding: "1.5rem" }}>
            <div className="stat-label">You pay now</div>
            {savingsLoading || subsLoading ? (
              <div className="skeleton" style={{ height: 44, marginTop: 8, borderRadius: 8 }} />
            ) : (
              <>
                <div className="stat-value" style={{ color: "var(--red)", marginTop: "0.4rem" }}>
                  ${(totalCurrentCents / 100).toFixed(2)}
                </div>
                <div className="stat-sub" style={{ marginTop: "0.3rem" }}>
                  per month · {activeSubs.length} service{activeSubs.length !== 1 ? "s" : ""}
                </div>
              </>
            )}
          </div>

          {/* Plan avg */}
          <div className="card" style={{ padding: "1.5rem" }}>
            <div className="stat-label">With StreamSense</div>
            {planLoading ? (
              <div className="skeleton" style={{ height: 44, marginTop: 8, borderRadius: 8 }} />
            ) : (
              <>
                <div className="stat-value" style={{ color: "var(--green)", marginTop: "0.4rem" }}>
                  ${(optimizedCents / 100).toFixed(2)}
                </div>
                <div className="stat-sub" style={{ marginTop: "0.3rem" }}>
                  avg/month · 1–2 services
                </div>
              </>
            )}
          </div>

          {/* Monthly savings */}
          <div className="card-highlight" style={{ padding: "1.5rem" }}>
            <div className="stat-label">Monthly savings</div>
            <div className="stat-value gradient-text" style={{ marginTop: "0.4rem" }}>
              ${(monthlyDiff / 100).toFixed(2)}
            </div>
            <div className="stat-sub" style={{ marginTop: "0.3rem" }}>
              = <strong style={{ color: "var(--green)" }}>${(annualDiff / 100).toFixed(0)}/yr</strong>
            </div>
          </div>

          {/* Watchlist coverage */}
          <div className="card" style={{ padding: "1.5rem" }}>
            <div className="stat-label">Watchlist</div>
            <div className="stat-value" style={{ marginTop: "0.4rem" }}>
              {watchlist.length}
            </div>
            <div className="stat-sub" style={{ marginTop: "0.3rem" }}>
              titles · all covered by plan
            </div>
          </div>
        </div>
      </section>

      {/* ── This month's action ──────────────────────────────────────── */}
      {!planLoading && hasActions && currentMonthPlan && (
        <section style={{ marginBottom: "2rem" }}>
          <div className="card-action" style={{ padding: "1.5rem 1.75rem" }}>
            <div
              style={{
                display: "flex",
                alignItems: "flex-start",
                justifyContent: "space-between",
                gap: "1rem",
                flexWrap: "wrap",
              }}
            >
              <div style={{ flex: 1, minWidth: 260 }}>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "0.6rem",
                    marginBottom: "0.75rem",
                  }}
                >
                  <span
                    style={{
                      background: "var(--green)",
                      borderRadius: 6,
                      padding: "0.2rem 0.5rem",
                      fontSize: "0.7rem",
                      fontWeight: 700,
                      color: "#000",
                      letterSpacing: "0.5px",
                    }}
                  >
                    ACTION NEEDED
                  </span>
                  <span className="muted" style={{ fontSize: "0.8rem" }}>
                    {formatYearMonth(currentMonthPlan.yearMonth)}
                  </span>
                </div>

                <div style={{ fontSize: "1.05rem", fontWeight: 600, lineHeight: 1.5, marginBottom: "0.5rem" }}>
                  {cancels.length > 0 && (
                    <span>
                      Cancel{" "}
                      {cancels.map((c: any, i: number) => (
                        <span key={c.service}>
                          {i > 0 && " + "}
                          <span style={{ color: "var(--red)" }}>{c.name}</span>
                        </span>
                      ))}
                      {subscribes.length > 0 && ", subscribe "}
                    </span>
                  )}
                  {subscribes.map((s: any, i: number) => (
                    <span key={s.service}>
                      {cancels.length === 0 && i > 0 && " + "}
                      <span style={{ color: "var(--green)" }}>{s.name}</span>
                    </span>
                  ))}
                  .
                </div>

                <p className="muted" style={{ fontSize: "0.875rem", lineHeight: 1.6 }}>
                  {currentMonthPlan.note}
                </p>

                {/* Savings chip */}
                {currentMonthPlan.savingsCents > 0 && (
                  <div
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "0.4rem",
                      marginTop: "0.75rem",
                      padding: "0.3rem 0.75rem",
                      borderRadius: 999,
                      background: "rgba(34,197,94,.12)",
                      color: "var(--green)",
                      fontSize: "0.85rem",
                      fontWeight: 700,
                    }}
                  >
                    Saves ${(currentMonthPlan.savingsCents / 100).toFixed(2)} this month
                  </div>
                )}
              </div>

              {/* Action buttons */}
              <div style={{ display: "flex", flexDirection: "column", gap: "0.6rem", minWidth: 200 }}>
                {cancels.map((c: any) => (
                  <a
                    key={c.service}
                    href={SERVICE_LINKS[c.service]?.manage ?? "#"}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-red"
                    style={{ justifyContent: "center" }}
                  >
                    Cancel {c.name} ↗
                  </a>
                ))}
                {subscribes.map((s: any) => (
                  <a
                    key={s.service}
                    href={SERVICE_LINKS[s.service]?.subscribe ?? "#"}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-green"
                    style={{ justifyContent: "center" }}
                  >
                    Subscribe {s.name} ↗
                  </a>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* ── 6-Month Rotation Plan ────────────────────────────────────── */}
      <section style={{ marginBottom: "2.5rem" }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            marginBottom: "1rem",
          }}
        >
          <h2 className="section-title">6-Month Rotation Plan</h2>
          <span className="muted" style={{ fontSize: "0.8rem" }}>
            Scroll for full plan →
          </span>
        </div>

        {planLoading ? (
          <div style={{ display: "flex", gap: "0.75rem" }}>
            {[1, 2, 3].map((i) => <SkeletonCard key={i} height={220} />)}
          </div>
        ) : plan.length === 0 ? (
          <div className="card" style={{ padding: "2rem", textAlign: "center" }}>
            <p className="muted">No rotation plan found. Complete onboarding to build one.</p>
            <a href="/onboarding" className="btn btn-green" style={{ marginTop: "1rem", display: "inline-flex" }}>
              Start onboarding →
            </a>
          </div>
        ) : (
          <div className="timeline-scroll">
            <div className="timeline-track">
              {plan.map((month: any) => {
                const isCurrent = isCurrentMonth(month.yearMonth);
                const isNext = !isCurrent && plan.findIndex((m: any) => isCurrentMonth(m.yearMonth)) === plan.indexOf(month) - 1;
                const monthCancels: any[] = month.action?.cancel ?? [];
                const monthSubscribes: any[] = month.action?.subscribe ?? [];
                return (
                  <div
                    key={month.yearMonth}
                    className={`timeline-month ${isCurrent ? "active" : "future"}`}
                  >
                    {/* Header */}
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        marginBottom: "1rem",
                      }}
                    >
                      <span style={{ fontWeight: 700, fontSize: "0.95rem" }}>
                        {formatYearMonth(month.yearMonth)}
                      </span>
                      {isCurrent && (
                        <span className="badge badge-green" style={{ fontSize: "0.65rem" }}>
                          Now
                        </span>
                      )}
                      {isNext && (
                        <span className="badge badge-amber" style={{ fontSize: "0.65rem" }}>
                          Up next
                        </span>
                      )}
                    </div>

                    {/* Services */}
                    <div style={{ display: "flex", flexDirection: "column", gap: "0.4rem", marginBottom: "0.9rem" }}>
                      {month.services?.map((s: any) => (
                        <div
                          key={s.service}
                          style={{
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "space-between",
                            gap: "0.4rem",
                          }}
                        >
                          <ServiceBadge serviceKey={s.service} planTier={s.planTier} />
                          <span className="muted" style={{ fontSize: "0.75rem" }}>
                            ${(s.priceCents / 100).toFixed(2)}
                          </span>
                        </div>
                      ))}
                    </div>

                    {/* Cost */}
                    <div
                      style={{
                        fontWeight: 800,
                        fontSize: "1.25rem",
                        letterSpacing: "-0.5px",
                        color: "var(--green)",
                        marginBottom: "0.25rem",
                      }}
                    >
                      ${(month.totalCents / 100).toFixed(2)}/mo
                    </div>
                    {month.savingsCents > 0 && (
                      <div style={{ fontSize: "0.72rem", color: "var(--muted)", marginBottom: "0.9rem" }}>
                        Save ${(month.savingsCents / 100).toFixed(2)} vs current
                      </div>
                    )}

                    {/* Titles */}
                    <div
                      style={{
                        borderTop: "1px solid var(--card-border)",
                        paddingTop: "0.75rem",
                        display: "flex",
                        flexDirection: "column",
                        gap: "0.3rem",
                      }}
                    >
                      {month.titles?.slice(0, 3).map((t: any) => (
                        <div key={t.slug ?? t.name} style={{ fontSize: "0.78rem", color: "var(--muted)" }}>
                          · {t.name}
                        </div>
                      ))}
                    </div>

                    {/* Switch actions */}
                    {(monthCancels.length > 0 || monthSubscribes.length > 0) && (
                      <div
                        style={{
                          borderTop: "1px solid var(--card-border)",
                          paddingTop: "0.65rem",
                          marginTop: "0.65rem",
                          fontSize: "0.72rem",
                          display: "flex",
                          flexDirection: "column",
                          gap: "0.25rem",
                        }}
                      >
                        {monthCancels.map((c: any) => (
                          <div key={c.service} style={{ color: "var(--red)" }}>
                            ✕ Cancel {c.name}
                          </div>
                        ))}
                        {monthSubscribes.map((s: any) => (
                          <div key={s.service} style={{ color: "var(--green)" }}>
                            + Add {s.name}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}

              {/* Total savings card */}
              <div
                style={{
                  width: 200,
                  flexShrink: 0,
                  borderRadius: "var(--radius)",
                  padding: "1.5rem 1.25rem",
                  border: "1px solid rgba(34,197,94,.2)",
                  background: "rgba(34,197,94,.04)",
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "center",
                  alignItems: "center",
                  textAlign: "center",
                  gap: "0.4rem",
                }}
              >
                <div style={{ fontSize: "0.75rem", color: "var(--muted)" }}>6-month total savings</div>
                <div
                  className="gradient-text"
                  style={{ fontSize: "2.25rem", fontWeight: 800, letterSpacing: "-1px" }}
                >
                  ${(plan.reduce((sum: number, m: any) => sum + (m.savingsCents ?? 0), 0) / 100).toFixed(0)}
                </div>
                <div style={{ fontSize: "0.75rem", color: "var(--muted)" }}>
                  ≈ ${(annualDiff / 100).toFixed(0)}/yr
                </div>
                <div
                  style={{
                    marginTop: "0.4rem",
                    fontSize: "0.75rem",
                    color: "var(--green)",
                    fontWeight: 600,
                  }}
                >
                  All {watchlist.length} titles covered ✓
                </div>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* ── Watch Tonight ────────────────────────────────────────────── */}
      {tonight.length > 0 && (
        <section style={{ marginBottom: "2.5rem" }}>
          <h2 className="section-title" style={{ marginBottom: "1rem" }}>
            Watch tonight
          </h2>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))",
              gap: "0.75rem",
            }}
          >
            {tonight.map((t: any) => (
              <div
                key={t.id}
                className="card"
                style={{
                  padding: "1.1rem 1.25rem",
                  borderLeft: `3px solid ${getServiceColor(t.service)}`,
                }}
              >
                <div style={{ fontWeight: 600, marginBottom: "0.4rem" }}>{t.name}</div>
                <div style={{ display: "flex", gap: "0.4rem", alignItems: "center" }}>
                  <ServiceBadge serviceKey={t.service} />
                  <span className="badge badge-blue" style={{ fontSize: "0.65rem" }}>
                    Available now
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* ── Watchlist ────────────────────────────────────────────────── */}
      <section style={{ marginBottom: "2.5rem" }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            marginBottom: "1rem",
          }}
        >
          <h2 className="section-title">Your watchlist</h2>
          <span className="muted" style={{ fontSize: "0.8rem" }}>
            {watchlist.length} title{watchlist.length !== 1 ? "s" : ""}
          </span>
        </div>

        {wlLoading ? (
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))",
              gap: "0.75rem",
            }}
          >
            {[1, 2, 3, 4].map((i) => <SkeletonCard key={i} height={100} />)}
          </div>
        ) : watchlist.length === 0 ? (
          <div className="card" style={{ padding: "2rem", textAlign: "center" }}>
            <p className="muted">Your watchlist is empty.</p>
            <a href="/onboarding" className="btn btn-green" style={{ marginTop: "1rem", display: "inline-flex" }}>
              Add titles →
            </a>
          </div>
        ) : (
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))",
              gap: "0.75rem",
            }}
          >
            {watchlist.map((item: any) => {
              const t = item.title;
              if (!t) return null;
              const color = getServiceColor(t.service);
              return (
                <div
                  key={item.id}
                  className="card"
                  style={{
                    padding: "1.1rem 1.25rem",
                    borderLeft: `3px solid ${color}88`,
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      alignItems: "flex-start",
                      justifyContent: "space-between",
                      gap: "0.5rem",
                      marginBottom: "0.6rem",
                    }}
                  >
                    <div style={{ fontWeight: 600, fontSize: "0.95rem" }}>{t.name}</div>
                    <PriorityBadge priority={item.priority} />
                  </div>

                  <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap", alignItems: "center" }}>
                    <ServiceBadge serviceKey={t.service} planTier={t.planTier} />
                    <StatusBadge status={t.status} cadence={t.cadence} />
                    {t.planTier === "PREMIUM" && (
                      <span className="badge badge-amber" style={{ fontSize: "0.65rem" }}>
                        Premium tier
                      </span>
                    )}
                  </div>

                  {t.bingeReadyDate && t.status !== "COMPLETE" && (
                    <div className="muted" style={{ fontSize: "0.75rem", marginTop: "0.5rem" }}>
                      Binge-ready:{" "}
                      {new Date(t.bingeReadyDate).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })}
                    </div>
                  )}

                  {t.planTierNote && (
                    <div
                      style={{
                        marginTop: "0.5rem",
                        fontSize: "0.72rem",
                        color: "var(--amber)",
                        lineHeight: 1.4,
                      }}
                    >
                      ⚠ {t.planTierNote}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* ── Current subscriptions ────────────────────────────────────── */}
      <section>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            marginBottom: "1rem",
          }}
        >
          <h2 className="section-title">Current subscriptions</h2>
          <a href="/manage" className="btn btn-outline btn-sm">
            Manage →
          </a>
        </div>

        {subsLoading ? (
          <div style={{ display: "flex", gap: "0.75rem" }}>
            {[1, 2, 3].map((i) => <SkeletonCard key={i} height={80} />)}
          </div>
        ) : activeSubs.length === 0 ? (
          <div className="card" style={{ padding: "2rem", textAlign: "center" }}>
            <p className="muted">No active subscriptions yet.</p>
            <a href="/manage" className="btn btn-green" style={{ marginTop: "1rem", display: "inline-flex" }}>
              Add a service →
            </a>
          </div>
        ) : (
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))",
              gap: "0.75rem",
            }}
          >
            {activeSubs.map((sub: any) => {
              const color = getServiceColor(sub.service);
              const links = SERVICE_LINKS[sub.service];
              return (
                <div
                  key={sub.id}
                  className="card"
                  style={{ padding: "1.25rem", borderTop: `3px solid ${color}` }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                    <div>
                      <div style={{ fontWeight: 700, color }}>{getServiceName(sub.service)}</div>
                      <div className="muted" style={{ fontSize: "0.78rem", marginTop: "0.2rem" }}>
                        {sub.planTier === "PREMIUM" ? "Premium" : sub.planTier === "STANDARD_ADS" ? "With Ads" : "Standard"}
                      </div>
                    </div>
                    <div style={{ textAlign: "right" }}>
                      <div style={{ fontWeight: 700, fontSize: "1.05rem" }}>
                        ${(sub.monthlyPrice / 100).toFixed(2)}
                      </div>
                      <div className="muted" style={{ fontSize: "0.72rem" }}>/mo</div>
                    </div>
                  </div>
                  {sub.renewalDate && (
                    <div className="muted" style={{ fontSize: "0.75rem", marginTop: "0.75rem" }}>
                      Renews{" "}
                      {new Date(sub.renewalDate).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                      })}
                    </div>
                  )}
                  {links && (
                    <a
                      href={links.manage}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-outline btn-sm"
                      style={{ marginTop: "0.75rem", width: "100%", justifyContent: "center" }}
                    >
                      Manage ↗
                    </a>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}
