"use client";

type Props = { valueCents: number; goalCents?: number; label?: string; };

export default function SavingsDial({ valueCents, goalCents = 5000, label = "Month-to-date" }: Props) {
  const value = Math.max(0, valueCents);
  const pct = Math.max(0, Math.min(1, goalCents ? value / goalCents : 0));

  const size = 200;
  const stroke = 14;
  const r = (size - stroke) / 2;
  const c = Math.PI * r;
  const dash = c * pct;

  return (
    <div className="flex items-center gap-6 p-4 card">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="block">
        <defs>
          <linearGradient id="dial" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="var(--green)" />
            <stop offset="100%" stopColor="var(--blue)" />
          </linearGradient>
        </defs>

        {/* background ring */}
        <circle cx={size/2} cy={size/2} r={r} stroke="rgba(255,255,255,0.08)" strokeWidth={stroke} fill="none" />

        {/* progress ring */}
        <circle
          cx={size/2} cy={size/2} r={r}
          stroke="url(#dial)" strokeWidth={stroke} fill="none"
          strokeLinecap="round"
          strokeDasharray={`${dash} ${c - dash}`}
          transform={`rotate(-90 ${size/2} ${size/2})`}
        />

        {/* center labels */}
        <text x="50%" y="46%" dominantBaseline="middle" textAnchor="middle" style={{fontSize:22, fontWeight:700}} fill="#fff">
          ${(value/100).toFixed(2)}
        </text>
        <text x="50%" y="60%" dominantBaseline="middle" textAnchor="middle" style={{fontSize:12}} fill="var(--muted)">
          {label}
        </text>
        <text x="50%" y="72%" dominantBaseline="middle" textAnchor="middle" style={{fontSize:12}} fill="var(--muted)">
          Goal ${(goalCents/100).toFixed(0)}
        </text>
      </svg>

      <div className="space-y-3">
        <div className="muted text-sm">Progress</div>
        <div className="text-3xl font-semibold">{Math.round(pct * 100)}%</div>
        <div className="muted text-sm">Lifetime</div>
        <div className="text-lg font-medium">${Math.max(0, valueCents)/1000 === 0 ? "0.00" : ((valueCents)/100).toFixed(2)}</div>
      </div>
    </div>
  );
}
