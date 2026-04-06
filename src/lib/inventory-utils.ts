export type InventoryCategory = "Fashion" | "FMCG" | "Electronics" | "Furniture" | "Industrial";

export type InventoryStatus = "Active" | "Slow Moving" | "At Risk" | "Dead Stock";

export type LifecycleRange = {
  category: InventoryCategory;
  minDays: number;
  maxDays: number;
};

export const CATEGORY_LIFECYCLE_RANGES: Record<InventoryCategory, LifecycleRange> = {
  Fashion: { category: "Fashion", minDays: 30, maxDays: 90 },
  FMCG: { category: "FMCG", minDays: 90, maxDays: 180 },
  Electronics: { category: "Electronics", minDays: 180, maxDays: 365 },
  Furniture: { category: "Furniture", minDays: 180, maxDays: 365 },
  Industrial: { category: "Industrial", minDays: 540, maxDays: 720 },
};

const CATEGORY_ALIASES: Record<string, InventoryCategory> = {
  Food: "FMCG",
  Home: "Furniture",
};

export function getCategoryLifecycleRange(category: string): LifecycleRange {
  const normalized = (CATEGORY_ALIASES[category] ?? category) as InventoryCategory;
  return CATEGORY_LIFECYCLE_RANGES[normalized] ?? CATEGORY_LIFECYCLE_RANGES.Electronics;
}

export function getLifecycleInfoText(category: string): string {
  const r = getCategoryLifecycleRange(category);
  return `Lifecycle: ${r.minDays}–${r.maxDays} days (${r.category})`;
}

export function getCategoryDescription(category: string): string {
  const r = getCategoryLifecycleRange(category);
  return `${r.category} lifecycle range is ${r.minDays}–${r.maxDays} days.`;
}

export function getInventoryStatus(daysUnsold: number, category: string): InventoryStatus {
  const { minDays, maxDays } = getCategoryLifecycleRange(category);
  const mid = minDays + 0.5 * (maxDays - minDays);

  if (daysUnsold < minDays) return "Active";
  if (daysUnsold >= minDays && daysUnsold < mid) return "Slow Moving";
  if (daysUnsold >= mid && daysUnsold <= maxDays) return "At Risk";
  return "Dead Stock";
}

export function getLifecycleProgress(daysUnsold: number, category: string): number {
  const { minDays, maxDays } = getCategoryLifecycleRange(category);
  if (daysUnsold < minDays) return 0;
  const raw = (daysUnsold - minDays) / (maxDays - minDays);
  return Math.max(0, Math.min(1, raw));
}

export function getStatusColor(status: InventoryStatus): string {
  switch (status) {
    case "Active":
      return "bg-accent/15 text-accent border-0";
    case "Slow Moving":
      return "bg-warning/15 text-warning border-0";
    case "At Risk":
      return "bg-orange-500/15 text-orange-600 border-0";
    case "Dead Stock":
      return "bg-destructive/15 text-destructive border-0";
  }
}
