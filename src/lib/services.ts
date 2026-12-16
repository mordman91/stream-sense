export const SERVICES = {
  NETFLIX: {
    name: "Netflix",
    color: "#E50914",
    tiers: {
      STANDARD_ADS: { name: "Standard with Ads", priceCents: 799 },
      STANDARD: { name: "Standard", priceCents: 1549 },
      PREMIUM: { name: "Premium", priceCents: 2299 },
    },
    defaultTier: "STANDARD",
    manageUrl: "https://www.netflix.com/YourAccount",
    subscribeUrl: "https://www.netflix.com/signup",
  },
  DISNEY: {
    name: "Disney+",
    color: "#1133A6",
    tiers: {
      STANDARD_ADS: { name: "Basic (with Ads)", priceCents: 799 },
      STANDARD: { name: "Standard (No Ads)", priceCents: 1399 },
    },
    defaultTier: "STANDARD",
    manageUrl: "https://www.disneyplus.com/account",
    subscribeUrl: "https://www.disneyplus.com/sign-up",
  },
  HULU: {
    name: "Hulu",
    color: "#1CE783",
    tiers: {
      STANDARD_ADS: { name: "With Ads", priceCents: 799 },
      STANDARD: { name: "No Ads", priceCents: 1799 },
    },
    defaultTier: "STANDARD",
    manageUrl: "https://secure.hulu.com/account",
    subscribeUrl: "https://signup.hulu.com/plans",
  },
  PRIME: {
    name: "Prime Video",
    color: "#00A8E0",
    tiers: {
      STANDARD: { name: "Prime Video", priceCents: 899 },
    },
    defaultTier: "STANDARD",
    manageUrl: "https://www.amazon.com/your-account",
    subscribeUrl: "https://www.primevideo.com/",
  },
  MAX: {
    name: "Max",
    color: "#002BE7",
    tiers: {
      STANDARD_ADS: { name: "With Ads", priceCents: 999 },
      STANDARD: { name: "Ad-Free", priceCents: 1599 },
      PREMIUM: { name: "Ultimate", priceCents: 1999 },
    },
    defaultTier: "STANDARD",
    manageUrl: "https://www.max.com/account",
    subscribeUrl: "https://www.max.com",
  },
  APPLETV: {
    name: "Apple TV+",
    color: "#888888",
    tiers: {
      STANDARD: { name: "Apple TV+", priceCents: 999 },
    },
    defaultTier: "STANDARD",
    manageUrl: "https://tv.apple.com/account/subscriptions",
    subscribeUrl: "https://tv.apple.com",
  },
  PEACOCK: {
    name: "Peacock",
    color: "#6B4FA0",
    tiers: {
      STANDARD_ADS: { name: "Premium", priceCents: 799 },
      STANDARD: { name: "Premium Plus", priceCents: 1399 },
    },
    defaultTier: "STANDARD_ADS",
    manageUrl: "https://www.peacocktv.com/account",
    subscribeUrl: "https://www.peacocktv.com/start",
  },
  PARAMOUNT: {
    name: "Paramount+",
    color: "#0064FF",
    tiers: {
      STANDARD_ADS: { name: "Essential", priceCents: 799 },
      PREMIUM: { name: "Premium", priceCents: 1399 },
    },
    defaultTier: "STANDARD_ADS",
    manageUrl: "https://www.paramountplus.com/account/",
    subscribeUrl: "https://www.paramountplus.com/",
  },
} as const;

export type ServiceKey = keyof typeof SERVICES;

export function getServiceMeta(key: string) {
  return SERVICES[key as ServiceKey] ?? null;
}

export function getServiceColor(key: string): string {
  return getServiceMeta(key)?.color ?? "#555555";
}

export function getServiceName(key: string): string {
  return getServiceMeta(key)?.name ?? key;
}

export function getTierName(service: string, tier: string): string {
  const meta = getServiceMeta(service);
  if (!meta) return tier;
  const tiers = meta.tiers as Record<string, { name: string; priceCents: number }>;
  return tiers[tier]?.name ?? tier;
}

export function getTierPrice(service: string, tier: string): number {
  const meta = getServiceMeta(service);
  if (!meta) return 0;
  const tiers = meta.tiers as Record<string, { name: string; priceCents: number }>;
  return tiers[tier]?.priceCents ?? 0;
}

// Legacy compat
export const SERVICE_META = Object.fromEntries(
  Object.entries(SERVICES).map(([k, v]) => [
    k,
    { name: v.name, defaultPriceCents: (v.tiers as any)[v.defaultTier]?.priceCents ?? 0 },
  ]),
);
