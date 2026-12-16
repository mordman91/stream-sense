"use client";
import { useState } from "react";
import useSWR, { mutate } from "swr";
import { SERVICES, getServiceColor, getServiceName, type ServiceKey } from "@/lib/services";

const fetcher = async (u: string) => {
  const r = await fetch(u);
  const data = await r.json().catch(() => null);
  if (!r.ok) throw new Error((data as any)?.error ?? `HTTP ${r.status}`);
  return data;
};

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

export default function Manage() {
  const { data: subsRaw, isLoading } = useSWR("/api/subscriptions", fetcher);
  const { data: savingsRaw } = useSWR("/api/savings", fetcher);

  const [adding, setAdding] = useState<string | null>(null);
  const [addTier, setAddTier] = useState("STANDARD");

  const subs: any[] = Array.isArray(subsRaw) ? subsRaw : [];
  const activeSubs = subs.filter((s) => s.status === "ACTIVE");
  const totalCents = activeSubs.reduce((sum: number, s: any) => sum + s.monthlyPrice, 0);

  const subscribedServices = new Set(activeSubs.map((s: any) => s.service));

  const handleAdd = async (serviceKey: string, tierKey: string) => {
    const meta = SERVICES[serviceKey as ServiceKey];
    if (!meta) return;
    const tiers = meta.tiers as Record<string, { name: string; priceCents: number }>;
    const tier = tiers[tierKey];
    if (!tier) return;

    await fetch("/api/subscriptions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        service: serviceKey,
        planTier: tierKey,
        monthlyPrice: tier.priceCents,
        status: "ACTIVE",
      }),
    });
    await mutate("/api/subscriptions");
    await mutate("/api/savings");
    setAdding(null);
  };

  const handleUpdateStatus = async (service: string, status: string) => {
    const sub = subs.find((s) => s.service === service);
    if (!sub) return;
    await fetch("/api/subscriptions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...sub, status }),
    });
    await mutate("/api/subscriptions");
    await mutate("/api/savings");
  };

  return (
    <main style={{ maxWidth: 900, margin: "0 auto", padding: "2.5rem 1.5rem 5rem" }}>
      <div style={{ marginBottom: "2rem" }}>
        <h1 style={{ fontSize: "1.75rem", fontWeight: 800, letterSpacing: "-0.5px" }}>
          My Services
        </h1>
        <p className="muted" style={{ marginTop: "0.4rem" }}>
          Track what you pay. StreamSense shows you what to keep and what to cancel.
        </p>
      </div>

      {/* ── Spend summary ──────────────────────────────────────────── */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
          gap: "1rem",
          marginBottom: "2rem",
        }}
      >
        <div className="card" style={{ padding: "1.25rem" }}>
          <div className="stat-label">Monthly spend</div>
          <div
            className="stat-value"
            style={{ color: totalCents > 3000 ? "var(--red)" : "var(--fg)", marginTop: "0.4rem" }}
          >
            ${(totalCents / 100).toFixed(2)}
          </div>
          <div className="stat-sub">{activeSubs.length} active service{activeSubs.length !== 1 ? "s" : ""}</div>
        </div>

        <div className="card" style={{ padding: "1.25rem" }}>
          <div className="stat-label">Annual spend</div>
          <div
            className="stat-value"
            style={{ color: "var(--fg)", marginTop: "0.4rem" }}
          >
            ${((totalCents * 12) / 100).toFixed(0)}
          </div>
          <div className="stat-sub">at current rate</div>
        </div>

        {savingsRaw?.optimized > 0 && (
          <div className="card-highlight" style={{ padding: "1.25rem" }}>
            <div className="stat-label">With StreamSense plan</div>
            <div
              className="stat-value gradient-text"
              style={{ marginTop: "0.4rem" }}
            >
              ${(((savingsRaw.current - savingsRaw.optimized) * 12) / 100).toFixed(0)}/yr
            </div>
            <div className="stat-sub" style={{ color: "var(--green)" }}>potential savings</div>
          </div>
        )}
      </div>

      {/* ── Active subscriptions ───────────────────────────────────── */}
      <section style={{ marginBottom: "2.5rem" }}>
        <h2 className="section-title" style={{ marginBottom: "1rem" }}>
          Active subscriptions
        </h2>

        {isLoading ? (
          <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
            {[1, 2, 3].map((i) => (
              <div key={i} className="skeleton" style={{ height: 80, borderRadius: 12 }} />
            ))}
          </div>
        ) : activeSubs.length === 0 ? (
          <div className="card" style={{ padding: "2rem", textAlign: "center" }}>
            <p className="muted">No active subscriptions tracked yet.</p>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: "0.6rem" }}>
            {activeSubs.map((sub: any) => {
              const color = getServiceColor(sub.service);
              const links = SERVICE_LINKS[sub.service];
              const meta = SERVICES[sub.service as ServiceKey];
              const tiers = meta?.tiers as Record<string, { name: string; priceCents: number }> | undefined;
              const tierName = tiers?.[sub.planTier]?.name ?? sub.planTier;
              return (
                <div
                  key={sub.id}
                  className="card"
                  style={{
                    padding: "1rem 1.25rem",
                    display: "flex",
                    alignItems: "center",
                    gap: "1rem",
                    flexWrap: "wrap",
                  }}
                >
                  <div
                    style={{
                      width: 40,
                      height: 40,
                      borderRadius: 10,
                      background: color + "22",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      flexShrink: 0,
                      fontSize: "0.65rem",
                      fontWeight: 800,
                      color,
                      letterSpacing: "0.5px",
                    }}
                  >
                    {getServiceName(sub.service).substring(0, 3).toUpperCase()}
                  </div>

                  <div style={{ flex: 1, minWidth: 160 }}>
                    <div style={{ fontWeight: 700 }}>{getServiceName(sub.service)}</div>
                    <div className="muted" style={{ fontSize: "0.78rem", marginTop: "0.1rem" }}>
                      {tierName}
                      {sub.renewalDate && (
                        <span>
                          {" "}· Renews{" "}
                          {new Date(sub.renewalDate).toLocaleDateString("en-US", {
                            month: "short",
                            day: "numeric",
                          })}
                        </span>
                      )}
                    </div>
                  </div>

                  <div
                    style={{
                      fontWeight: 800,
                      fontSize: "1.1rem",
                      minWidth: 70,
                      textAlign: "right",
                    }}
                  >
                    ${(sub.monthlyPrice / 100).toFixed(2)}
                    <span className="muted" style={{ fontSize: "0.75rem", fontWeight: 400 }}>
                      /mo
                    </span>
                  </div>

                  <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
                    {links && (
                      <>
                        <a
                          href={links.subscribe}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn btn-outline btn-sm"
                        >
                          Visit ↗
                        </a>
                        <a
                          href={links.manage}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn btn-red btn-sm"
                        >
                          Cancel ↗
                        </a>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* ── Add a service ─────────────────────────────────────────── */}
      <section>
        <h2 className="section-title" style={{ marginBottom: "1rem" }}>
          Add a service
        </h2>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))",
            gap: "0.75rem",
          }}
        >
          {Object.entries(SERVICES).map(([key, meta]) => {
            const isActive = subscribedServices.has(key);
            const isExpanding = adding === key;
            const color = meta.color;
            const tiers = meta.tiers as Record<string, { name: string; priceCents: number }>;

            return (
              <div
                key={key}
                className="card"
                style={{
                  padding: "1.25rem",
                  border: isActive
                    ? `1px solid ${color}44`
                    : "1px solid var(--card-border)",
                  opacity: isActive ? 0.6 : 1,
                }}
              >
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  <span style={{ fontWeight: 700, color: isActive ? color : "var(--fg)" }}>
                    {meta.name}
                  </span>
                  {isActive && (
                    <span className="badge badge-green" style={{ fontSize: "0.65rem" }}>
                      Active
                    </span>
                  )}
                </div>

                {!isActive && (
                  <>
                    <div className="muted" style={{ fontSize: "0.78rem", marginTop: "0.3rem", marginBottom: "0.9rem" }}>
                      from ${(tiers[Object.keys(tiers)[0]].priceCents / 100).toFixed(2)}/mo
                    </div>

                    {!isExpanding ? (
                      <button
                        className="btn btn-outline btn-sm"
                        style={{ width: "100%", justifyContent: "center" }}
                        onClick={() => {
                          setAdding(key);
                          setAddTier(meta.defaultTier);
                        }}
                      >
                        + Add
                      </button>
                    ) : (
                      <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
                        <select
                          value={addTier}
                          onChange={(e) => setAddTier(e.target.value)}
                          className="input"
                          style={{ fontSize: "0.8rem", padding: "0.4rem 0.6rem" }}
                        >
                          {Object.entries(tiers).map(([t, info]) => (
                            <option key={t} value={t}>
                              {info.name} — ${(info.priceCents / 100).toFixed(2)}/mo
                            </option>
                          ))}
                        </select>
                        <div style={{ display: "flex", gap: "0.4rem" }}>
                          <button
                            className="btn btn-green btn-sm"
                            style={{ flex: 1, justifyContent: "center" }}
                            onClick={() => handleAdd(key, addTier)}
                          >
                            Confirm
                          </button>
                          <button
                            className="btn btn-ghost btn-sm"
                            onClick={() => setAdding(null)}
                          >
                            ✕
                          </button>
                        </div>
                      </div>
                    )}
                  </>
                )}
              </div>
            );
          })}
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
