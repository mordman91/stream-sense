import Link from "next/link";

const STATS = [
  { value: "$240", label: "avg. annual savings", sub: "per active user" },
  { value: "1–2", label: "services at a time", sub: "instead of 5+" },
  { value: "100%", label: "watchlist coverage", sub: "nothing gets missed" },
];

const HOW = [
  {
    step: "01",
    title: "Add what you want to watch",
    desc: "Build a watchlist of shows and movies across any streaming service. Set priorities — must-watch now, can wait, or someday.",
    color: "var(--green)",
  },
  {
    step: "02",
    title: "StreamSense builds your plan",
    desc: "Our rotation engine groups titles by service, checks release calendars, and schedules binge windows. Weekly shows wait for their finale before we schedule them.",
    color: "var(--blue)",
  },
  {
    step: "03",
    title: "Get reminded. Subscribe. Cancel. Repeat.",
    desc: "You get a push or email 3 days before each switch. One tap opens the service's cancel or subscribe page. Done in 2 minutes.",
    color: "var(--amber)",
  },
];

const SAMPLE_PLAN = [
  {
    month: "Dec",
    services: ["Netflix", "Paramount+"],
    cost: "$29.48",
    titles: ["Stranger Things S5", "Dexter S2"],
    action: "Cancel Hulu",
    saves: "$17.99",
    active: true,
  },
  {
    month: "Jan",
    services: ["Paramount+", "Max"],
    cost: "$29.98",
    titles: ["Dexter finale binge", "White Lotus S3"],
    action: "Cancel Netflix, add Max",
    saves: "$17.49",
    active: false,
  },
  {
    month: "Feb",
    services: ["Max", "Apple TV+"],
    cost: "$25.98",
    titles: ["Severance S3", "White Lotus wrap-up"],
    action: "Cancel Paramount+, add Apple TV+",
    saves: "$21.49",
    active: false,
  },
  {
    month: "May",
    services: ["Netflix"],
    cost: "$15.49",
    titles: ["New Netflix drops"],
    action: "Cancel Hulu + Disney+",
    saves: "$31.98",
    active: false,
  },
];

const PAIN_POINTS = [
  { stat: "62%", desc: "of subscribers say there are too many services" },
  { stat: "36%", desc: "pay for a service unused in the last 6 months" },
  { stat: "1 in 3", desc: "subscribers already rotate manually — with no tool to help" },
  { stat: "$112", desc: "average monthly cost for 7 services, up from $100 last year" },
];

export default function Landing() {
  return (
    <main>
      {/* ── Hero ────────────────────────────────────────────────────── */}
      <section
        style={{
          maxWidth: 1200,
          margin: "0 auto",
          padding: "6rem 1.5rem 4rem",
          textAlign: "center",
        }}
      >
        <div
          className="badge badge-green"
          style={{ marginBottom: "1.5rem", display: "inline-flex" }}
        >
          <span
            className="status-dot airing"
            style={{ marginRight: "0.35rem" }}
          />
          Now in beta · US only
        </div>

        <h1
          style={{
            fontSize: "clamp(2.5rem, 6vw, 4.5rem)",
            fontWeight: 800,
            lineHeight: 1.05,
            letterSpacing: "-1.5px",
            marginBottom: "1.25rem",
          }}
        >
          Watch everything.
          <br />
          <span className="gradient-text">Pay for one service at a time.</span>
        </h1>

        <p
          className="muted"
          style={{
            fontSize: "1.2rem",
            maxWidth: 560,
            margin: "0 auto 2.5rem",
            lineHeight: 1.6,
          }}
        >
          StreamSense builds your month-by-month rotation plan — so you catch every
          show on your list while paying for only one or two services at once.
        </p>

        <div style={{ display: "flex", gap: "0.75rem", justifyContent: "center", flexWrap: "wrap" }}>
          <Link href="/onboarding" className="btn btn-green btn-lg">
            Build my free plan →
          </Link>
          <Link href="/dashboard" className="btn btn-outline btn-lg">
            See demo
          </Link>
        </div>

        {/* Stats */}
        <div
          style={{
            display: "flex",
            gap: "1px",
            justifyContent: "center",
            marginTop: "4rem",
            background: "var(--card-border)",
            borderRadius: "var(--radius)",
            overflow: "hidden",
            maxWidth: 600,
            margin: "4rem auto 0",
          }}
        >
          {STATS.map((s) => (
            <div
              key={s.value}
              className="card"
              style={{
                flex: 1,
                padding: "1.5rem 1rem",
                borderRadius: 0,
                border: "none",
                borderRight: "1px solid var(--card-border)",
              }}
            >
              <div
                style={{
                  fontSize: "2rem",
                  fontWeight: 800,
                  letterSpacing: "-1px",
                  lineHeight: 1,
                }}
                className="gradient-text"
              >
                {s.value}
              </div>
              <div style={{ fontSize: "0.8rem", color: "var(--muted)", marginTop: "0.4rem" }}>
                {s.label}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ── The problem ─────────────────────────────────────────────── */}
      <section
        style={{
          background:
            "linear-gradient(0deg, transparent, rgba(239,68,68,.04), transparent)",
          padding: "4rem 1.5rem",
        }}
      >
        <div style={{ maxWidth: 1200, margin: "0 auto" }}>
          <div style={{ textAlign: "center", marginBottom: "3rem" }}>
            <div
              className="badge badge-red"
              style={{ marginBottom: "1rem", display: "inline-flex" }}
            >
              The problem
            </div>
            <h2
              style={{
                fontSize: "clamp(1.75rem, 4vw, 2.5rem)",
                fontWeight: 700,
                letterSpacing: "-0.5px",
              }}
            >
              Streaming is broken for viewers
            </h2>
            <p className="muted" style={{ marginTop: "0.75rem", maxWidth: 480, margin: "0.75rem auto 0" }}>
              Services keep raising prices. Shows scatter across a dozen platforms.
              Viewers manually rotate — badly — because no tool connects what they
              want to watch to what they should pay for.
            </p>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
              gap: "1rem",
            }}
          >
            {PAIN_POINTS.map((p) => (
              <div key={p.stat} className="card" style={{ padding: "1.5rem" }}>
                <div
                  style={{
                    fontSize: "2.25rem",
                    fontWeight: 800,
                    letterSpacing: "-1px",
                    color: "var(--red)",
                  }}
                >
                  {p.stat}
                </div>
                <div className="muted" style={{ fontSize: "0.875rem", marginTop: "0.5rem" }}>
                  {p.desc}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── How it works ────────────────────────────────────────────── */}
      <section style={{ maxWidth: 1200, margin: "0 auto", padding: "5rem 1.5rem" }}>
        <div style={{ textAlign: "center", marginBottom: "3rem" }}>
          <div
            className="badge badge-blue"
            style={{ marginBottom: "1rem", display: "inline-flex" }}
          >
            How it works
          </div>
          <h2
            style={{
              fontSize: "clamp(1.75rem, 4vw, 2.5rem)",
              fontWeight: 700,
              letterSpacing: "-0.5px",
            }}
          >
            Watchlist → Plan → Done
          </h2>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
            gap: "1.5rem",
          }}
        >
          {HOW.map((h) => (
            <div key={h.step} className="card" style={{ padding: "2rem" }}>
              <div
                style={{
                  fontSize: "0.75rem",
                  fontWeight: 700,
                  color: h.color,
                  letterSpacing: "2px",
                  marginBottom: "1rem",
                  opacity: 0.8,
                }}
              >
                STEP {h.step}
              </div>
              <h3
                style={{
                  fontSize: "1.1rem",
                  fontWeight: 700,
                  marginBottom: "0.75rem",
                  letterSpacing: "-0.2px",
                }}
              >
                {h.title}
              </h3>
              <p className="muted" style={{ fontSize: "0.9rem", lineHeight: 1.65 }}>
                {h.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* ── Sample plan ─────────────────────────────────────────────── */}
      <section
        style={{
          background: "rgba(255,255,255,.015)",
          borderTop: "1px solid var(--card-border)",
          borderBottom: "1px solid var(--card-border)",
          padding: "5rem 1.5rem",
        }}
      >
        <div style={{ maxWidth: 1200, margin: "0 auto" }}>
          <div style={{ textAlign: "center", marginBottom: "3rem" }}>
            <div
              className="badge badge-green"
              style={{ marginBottom: "1rem", display: "inline-flex" }}
            >
              Example rotation plan
            </div>
            <h2
              style={{
                fontSize: "clamp(1.75rem, 4vw, 2.5rem)",
                fontWeight: 700,
                letterSpacing: "-0.5px",
              }}
            >
              Your plan in action
            </h2>
            <p className="muted" style={{ marginTop: "0.75rem" }}>
              Currently paying: Netflix + Hulu + Paramount+ = $47.47/mo.
              <br />
              StreamSense builds this instead:
            </p>
          </div>

          <div style={{ display: "flex", gap: "0.75rem", overflowX: "auto", paddingBottom: "0.5rem" }}>
            {SAMPLE_PLAN.map((m) => (
              <div
                key={m.month}
                style={{
                  width: 220,
                  flexShrink: 0,
                  borderRadius: "var(--radius)",
                  padding: "1.25rem",
                  border: `1px solid ${m.active ? "rgba(34,197,94,.35)" : "var(--card-border)"}`,
                  background: m.active ? "rgba(34,197,94,.05)" : "var(--card)",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    marginBottom: "1rem",
                  }}
                >
                  <span style={{ fontWeight: 700, fontSize: "0.95rem" }}>{m.month} 2026{m.month === "Jan" || m.month === "Feb" || m.month === "May" ? " 7" : ""}</span>
                  {m.active && (
                    <span className="badge badge-green" style={{ fontSize: "0.65rem" }}>
                      Now
                    </span>
                  )}
                </div>
                <div style={{ marginBottom: "0.75rem" }}>
                  {m.services.map((s) => (
                    <div
                      key={s}
                      style={{
                        fontSize: "0.8rem",
                        fontWeight: 600,
                        padding: "0.2rem 0",
                        color: "var(--fg)",
                      }}
                    >
                      ▸ {s}
                    </div>
                  ))}
                </div>
                <div
                  style={{
                    fontSize: "1.3rem",
                    fontWeight: 800,
                    letterSpacing: "-0.5px",
                    color: "var(--green)",
                    marginBottom: "0.25rem",
                  }}
                >
                  {m.cost}
                </div>
                <div style={{ fontSize: "0.72rem", color: "var(--muted)", marginBottom: "0.75rem" }}>
                  Save {m.saves} vs current
                </div>
                <div
                  style={{
                    fontSize: "0.75rem",
                    color: "var(--muted)",
                    borderTop: "1px solid var(--card-border)",
                    paddingTop: "0.75rem",
                  }}
                >
                  {m.titles.map((t) => (
                    <div key={t} style={{ marginBottom: "0.2rem" }}>
                      · {t}
                    </div>
                  ))}
                </div>
              </div>
            ))}

            {/* Total savings summary */}
            <div
              style={{
                width: 200,
                flexShrink: 0,
                borderRadius: "var(--radius)",
                padding: "1.25rem",
                border: "1px solid rgba(34,197,94,.2)",
                background: "rgba(34,197,94,.04)",
                display: "flex",
                flexDirection: "column",
                justifyContent: "center",
                alignItems: "center",
                textAlign: "center",
                gap: "0.5rem",
              }}
            >
              <div style={{ fontSize: "0.75rem", color: "var(--muted)" }}>6-month total savings</div>
              <div
                className="gradient-text"
                style={{ fontSize: "2.5rem", fontWeight: 800, letterSpacing: "-1px" }}
              >
                $124
              </div>
              <div style={{ fontSize: "0.75rem", color: "var(--muted)" }}>≈ $248/yr</div>
              <div
                style={{
                  marginTop: "0.5rem",
                  fontSize: "0.75rem",
                  color: "var(--green)",
                  fontWeight: 600,
                }}
              >
                All 8 watchlist titles covered ✓
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Pricing ─────────────────────────────────────────────────── */}
      <section style={{ maxWidth: 1200, margin: "0 auto", padding: "5rem 1.5rem" }}>
        <div style={{ textAlign: "center", marginBottom: "3rem" }}>
          <h2
            style={{
              fontSize: "clamp(1.75rem, 4vw, 2.5rem)",
              fontWeight: 700,
              letterSpacing: "-0.5px",
            }}
          >
            Pays for itself — guaranteed
          </h2>
          <p className="muted" style={{ marginTop: "0.75rem" }}>
            If verified savings don't exceed the Plus fee in a year, we refund the difference.
          </p>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
            gap: "1.5rem",
            maxWidth: 700,
            margin: "0 auto",
          }}
        >
          <div className="card" style={{ padding: "2rem" }}>
            <div style={{ fontSize: "0.75rem", color: "var(--muted)", fontWeight: 600, letterSpacing: "1px", marginBottom: "1rem" }}>
              FREE
            </div>
            <div style={{ fontSize: "2rem", fontWeight: 800, marginBottom: "0.25rem" }}>$0</div>
            <div className="muted" style={{ fontSize: "0.85rem", marginBottom: "1.5rem" }}>forever</div>
            <div
              className="divider"
              style={{ marginBottom: "1.25rem" }}
            />
            {["Watchlist — unlimited titles", "Where to watch + plan tier alerts", "One rotation plan", "Switch reminders", "Manual spend tracking"].map((f) => (
              <div key={f} style={{ display: "flex", gap: "0.6rem", alignItems: "flex-start", marginBottom: "0.6rem", fontSize: "0.875rem" }}>
                <span style={{ color: "var(--green)", marginTop: "2px" }}>✓</span>
                <span>{f}</span>
              </div>
            ))}
            <Link href="/onboarding" className="btn btn-outline" style={{ width: "100%", marginTop: "1.5rem", justifyContent: "center" }}>
              Start free
            </Link>
          </div>

          <div
            className="card"
            style={{
              padding: "2rem",
              border: "1px solid rgba(34,197,94,.3)",
              background: "rgba(34,197,94,.04)",
              position: "relative",
            }}
          >
            <div
              className="badge badge-green"
              style={{ position: "absolute", top: "-12px", left: "50%", transform: "translateX(-50%)" }}
            >
              Most popular
            </div>
            <div style={{ fontSize: "0.75rem", color: "var(--green)", fontWeight: 600, letterSpacing: "1px", marginBottom: "1rem" }}>
              PLUS
            </div>
            <div style={{ fontSize: "2rem", fontWeight: 800, marginBottom: "0.25rem" }}>$2.99</div>
            <div className="muted" style={{ fontSize: "0.85rem", marginBottom: "1.5rem" }}>/month · $24/yr</div>
            <div className="divider" style={{ marginBottom: "1.25rem" }} />
            {[
              "Everything in Free",
              "Auto re-planning when releases move",
              "Leaving-soon & moved-title alerts",
              "Household profiles + budget cap",
              "Bank-linked subscription detection",
              "Deals & bundle finder",
              "Plus guarantee — saves or refunds",
            ].map((f) => (
              <div key={f} style={{ display: "flex", gap: "0.6rem", alignItems: "flex-start", marginBottom: "0.6rem", fontSize: "0.875rem" }}>
                <span style={{ color: "var(--green)", marginTop: "2px" }}>✓</span>
                <span>{f}</span>
              </div>
            ))}
            <Link href="/onboarding" className="btn btn-green" style={{ width: "100%", marginTop: "1.5rem", justifyContent: "center" }}>
              Start Plus free for 30 days
            </Link>
          </div>
        </div>
      </section>

      {/* ── Final CTA ───────────────────────────────────────────────── */}
      <section
        style={{
          background:
            "linear-gradient(135deg, rgba(34,197,94,.06), rgba(59,130,246,.06))",
          borderTop: "1px solid var(--card-border)",
          padding: "5rem 1.5rem",
          textAlign: "center",
        }}
      >
        <h2
          style={{
            fontSize: "clamp(1.75rem, 4vw, 2.75rem)",
            fontWeight: 800,
            letterSpacing: "-0.75px",
            marginBottom: "1rem",
          }}
        >
          Ready to stop overpaying?
        </h2>
        <p className="muted" style={{ maxWidth: 420, margin: "0 auto 2rem", fontSize: "1.05rem" }}>
          Build your first rotation plan in under 3 minutes. It's free.
        </p>
        <Link href="/onboarding" className="btn btn-green btn-lg">
          Build my plan →
        </Link>
      </section>

      {/* ── Footer ──────────────────────────────────────────────────── */}
      <footer
        style={{
          borderTop: "1px solid var(--card-border)",
          padding: "2rem 1.5rem",
          textAlign: "center",
        }}
      >
        <span className="muted-2" style={{ fontSize: "0.8rem" }}>
          © 2026 StreamSense · Availability data refreshed daily · StreamSense does not store passwords or payment cards
        </span>
      </footer>
    </main>
  );
}
