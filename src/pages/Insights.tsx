import { useInventory } from "@/context/InventoryContext";
import { Lightbulb, TrendingDown, ChartBar as BarChart3, TriangleAlert as AlertTriangle, Sparkles, PackageOpen, ArrowRight } from "lucide-react";
import { useMemo } from "react";
import { getCategoryLifecycleRange } from "@/lib/inventory-utils";
import { Badge } from "@/components/ui/badge";

type LifecycleCategory = "Fashion" | "FMCG" | "Electronics" | "Furniture" | "Industrial";

const CATEGORY_ANALYTICS: Record<LifecycleCategory, { title: string; depreciation: string; paragraphs: [string, string] }> = {
  Fashion: {
    title: "Fashion / Seasonal",
    depreciation: "20–40% drop post-season",
    paragraphs: [
      "Fashion inventory depreciates rapidly due to seasonal trends. Products typically lose 20–40% value after peak season, making early liquidation critical.",
      "Unsold fashion items beyond 60 days often face steep discounting pressure.",
    ],
  },
  FMCG: {
    title: "FMCG",
    depreciation: "Gradual decay based on shelf life",
    paragraphs: [
      "FMCG products have moderate shelf life but are sensitive to expiration and demand cycles. Overstocking can lead to gradual value erosion.",
      "Holding FMCG inventory too long increases storage and spoilage risks.",
    ],
  },
  Electronics: {
    title: "Electronics",
    depreciation: "~2% value drop per month",
    paragraphs: [
      "Electronics depreciate steadily due to rapid technological upgrades, losing approximately 1–3% value per month.",
      "Older models face declining demand as newer versions enter the market.",
    ],
  },
  Furniture: {
    title: "Furniture",
    depreciation: "Slow depreciation; higher holding cost",
    paragraphs: [
      "Furniture has slower depreciation but requires significant storage space, increasing holding costs over time.",
      "Bulk liquidation strategies are often more effective for furniture inventory.",
    ],
  },
  Industrial: {
    title: "Industrial",
    depreciation: "Long lifecycle; low liquidity",
    paragraphs: [
      "Industrial inventory has long lifecycle but low liquidity. Demand is irregular, making resale timing critical.",
      "Excess industrial stock can remain idle for extended periods without proper demand matching.",
    ],
  },
};

export default function Insights() {
  const { products } = useInventory();

  const unsold = products.filter(p => p.quantity > 0);
  const hasData = unsold.length > 0;

  const deadStock = unsold.filter(p => p.inventoryStatus === "Dead Stock");
  const atRisk = unsold.filter(p => p.inventoryStatus === "At Risk");
  const slowMoving = unsold.filter(p => p.inventoryStatus === "Slow Moving");
  const active = unsold.filter(p => p.inventoryStatus === "Active");
  const avgDays = unsold.length > 0 ? Math.round(unsold.reduce((s, p) => s + p.daysUnsold, 0) / unsold.length) : 0;
  const potentialRecovery = unsold.reduce((s, p) => s + p.suggestedPrice * p.quantity, 0);

  const totals = useMemo(() => {
    const totalOriginal = unsold.reduce((s, p) => s + p.originalPrice * p.quantity, 0);
    const totalSuggested = unsold.reduce((s, p) => s + p.suggestedPrice * p.quantity, 0);
    const lockedSlow = slowMoving.reduce((s, p) => s + p.originalPrice * p.quantity, 0);
    const lockedAtRisk = atRisk.reduce((s, p) => s + p.originalPrice * p.quantity, 0);
    const lockedDead = deadStock.reduce((s, p) => s + p.originalPrice * p.quantity, 0);
    const recoveryOpportunity = Math.max(0, totalOriginal - totalSuggested);
    return { totalOriginal, totalSuggested, lockedSlow, lockedAtRisk, lockedDead, recoveryOpportunity };
  }, [unsold, slowMoving, atRisk, deadStock]);

  const agingBuckets = useMemo(() => {
    if (!hasData) return [];
    const buckets = [
      { label: "Active", count: unsold.filter(p => p.inventoryStatus === "Active").length, color: "bg-accent" },
      { label: "Slow Moving", count: slowMoving.length, color: "bg-warning" },
      { label: "At Risk", count: atRisk.length, color: "bg-orange-500/60" },
      { label: "Dead Stock", count: deadStock.length, color: "bg-destructive" },
    ];
    return buckets;
  }, [unsold, hasData, deadStock, atRisk, slowMoving]);

  const maxBucket = Math.max(...agingBuckets.map(b => b.count), 1);

  const categoryCards = useMemo(() => {
    if (!hasData) return [];

    const categoryToItems = unsold.reduce<Record<LifecycleCategory, typeof unsold>>((acc, p) => {
      const lc = getCategoryLifecycleRange(p.category).category as LifecycleCategory;
      (acc[lc] ??= []).push(p);
      return acc;
    }, {} as Record<LifecycleCategory, typeof unsold>);

    const present = (Object.keys(categoryToItems) as LifecycleCategory[])
      .filter((c) => (categoryToItems[c]?.length ?? 0) > 0);

    return present.map((lc) => {
      const items = categoryToItems[lc] ?? [];
      const total = items.length;
      const risk = items.filter(i => i.inventoryStatus === "At Risk" || i.inventoryStatus === "Dead Stock").length;
      const dead = items.filter(i => i.inventoryStatus === "Dead Stock").length;
      const atRiskCount = items.filter(i => i.inventoryStatus === "At Risk").length;
      const slow = items.filter(i => i.inventoryStatus === "Slow Moving").length;
      const avgProgress = total > 0 ? items.reduce((s, i) => s + i.lifecycleProgress, 0) / total : 0;

      let dynamic: string;
      if (dead > 0) {
        dynamic = "Some inventory has crossed its lifecycle range, indicating potential capital loss.";
      } else if (atRiskCount >= 2 || (risk > 0 && avgProgress >= 0.75)) {
        dynamic = "Multiple items are approaching their lifecycle threshold. Early intervention can improve recovery.";
      } else if (slow > 0) {
        dynamic = "A portion of inventory is slow-moving. Small, targeted discounts can improve conversion without heavy margin loss.";
      } else {
        dynamic = "Inventory distribution appears balanced with low immediate risk.";
      }

      return {
        key: lc,
        title: CATEGORY_ANALYTICS[lc].title,
        depreciation: CATEGORY_ANALYTICS[lc].depreciation,
        paragraphs: CATEGORY_ANALYTICS[lc].paragraphs,
        dynamic,
        counts: { total, risk },
      };
    });
  }, [unsold, hasData]);

  const dynamicInsights = useMemo(() => {
    if (!hasData) return [];
    const insights: { icon: typeof TrendingDown; text: string; color: string; bg: string }[] = [];

    // Numeric: capital locked + risk share
    if (slowMoving.length > 0) {
      insights.push({
        icon: BarChart3,
        text: `₹${totals.lockedSlow.toLocaleString("en-IN")} capital is currently locked in slow-moving inventory.`,
        color: "text-warning",
        bg: "bg-warning/8",
      });
    }
    const riskShare = unsold.length > 0 ? Math.round(((atRisk.length + deadStock.length) / unsold.length) * 100) : 0;
    insights.push({
      icon: AlertTriangle,
      text: `${riskShare}% of inventory is At Risk or Dead Stock (${atRisk.length + deadStock.length}/${unsold.length} items).`,
      color: riskShare >= 35 ? "text-warning" : "text-muted-foreground",
      bg: riskShare >= 35 ? "bg-warning/8" : "bg-muted/40",
    });

    const closeToDeadstock = atRisk.filter(p => p.lifecycleProgress >= 0.85);
    if (closeToDeadstock.length > 0) {
      const top = closeToDeadstock
        .slice()
        .sort((a, b) => b.lifecycleProgress - a.lifecycleProgress)
        .slice(0, 2)
        .map(p => `"${p.name}" (${Math.round(p.lifecycleProgress * 100)}%)`);
      insights.push({
        icon: AlertTriangle,
        text: `${closeToDeadstock.length} item${closeToDeadstock.length !== 1 ? "s are" : " is"} close to becoming dead stock. Highest risk: ${top.join(", ")}.`,
        color: "text-warning",
        bg: "bg-warning/8",
      });
    } else if (atRisk.length > 0) {
      insights.push({
        icon: AlertTriangle,
        text: `${atRisk.length} item${atRisk.length !== 1 ? "s are" : " is"} in the at-risk stage. Consider bundling or targeted discounts before they cross the threshold.`,
        color: "text-warning",
        bg: "bg-warning/8",
      });
    }

    // Behavior: category-based signals (only if categories present)
    const hasFashion = unsold.some(p => getCategoryLifecycleRange(p.category).category === "Fashion");
    const hasElectronics = unsold.some(p => getCategoryLifecycleRange(p.category).category === "Electronics");
    if (hasFashion) {
      insights.push({
        icon: Sparkles,
        text: "Fashion items are entering post-season decline phase. Delays tend to force steeper markdowns after peak demand.",
        color: "text-warning",
        bg: "bg-warning/8",
      });
    }
    if (hasElectronics) {
      insights.push({
        icon: TrendingDown,
        text: "Electronics inventory shows early signs of obsolescence. New model releases can compress demand for older SKUs.",
        color: "text-accent",
        bg: "bg-accent/8",
      });
    }

    // Risk: 30-day additional loss estimate for highest-risk item (simple, category-aware)
    const highestRisk = [...atRisk, ...deadStock].sort((a, b) => b.lifecycleProgress - a.lifecycleProgress)[0];
    if (highestRisk) {
      const lc = getCategoryLifecycleRange(highestRisk.category).category as LifecycleCategory;
      const additionalLossPct =
        lc === "Fashion" ? 20 :
          lc === "Electronics" ? 2 :
            lc === "FMCG" ? 3 :
              lc === "Furniture" ? 1 :
                1;
      const additionalLossValue = Math.round((highestRisk.originalPrice * highestRisk.quantity) * (additionalLossPct / 100));
      insights.push({
        icon: AlertTriangle,
        text: `"${highestRisk.name}" may lose ~${additionalLossPct}% additional value if not liquidated within 30 days (≈ ₹${additionalLossValue.toLocaleString("en-IN")}).`,
        color: "text-destructive",
        bg: "bg-destructive/8",
      });
    }

    if (deadStock.length > 0) {
      const totalSuggested = deadStock.reduce((s, p) => s + p.suggestedPrice * p.quantity, 0);
      insights.push({
        icon: TrendingDown,
        text: `${deadStock.length} item${deadStock.length !== 1 ? "s have" : " has"} crossed lifecycle threshold — estimated liquidation value ₹${totalSuggested.toLocaleString("en-IN")}.`,
        color: "text-destructive",
        bg: "bg-destructive/8",
      });
    }

    // Category-aware: which category has the highest risk share (At Risk + Dead)
    const byCategory = unsold.reduce<Record<string, { total: number; risk: number }>>((acc, p) => {
      acc[p.category] ??= { total: 0, risk: 0 };
      acc[p.category].total += 1;
      if (p.inventoryStatus === "At Risk" || p.inventoryStatus === "Dead Stock") acc[p.category].risk += 1;
      return acc;
    }, {});
    const categoryRisk = Object.entries(byCategory)
      .map(([category, v]) => ({ category, riskShare: v.total > 0 ? v.risk / v.total : 0, total: v.total, risk: v.risk }))
      .sort((a, b) => b.riskShare - a.riskShare)[0];
    if (categoryRisk && categoryRisk.risk > 0) {
      insights.push({
        icon: Sparkles,
        text: `${categoryRisk.category} has the highest risk exposure: ${categoryRisk.risk}/${categoryRisk.total} item${categoryRisk.total !== 1 ? "s" : ""} are At Risk or Dead Stock.`,
        color: "text-accent",
        bg: "bg-accent/8",
      });
    } else if (active.length > 0 && atRisk.length === 0 && deadStock.length === 0) {
      insights.push({
        icon: Sparkles,
        text: `Inventory looks healthy: ${active.length}/${unsold.length} item${unsold.length !== 1 ? "s" : ""} are Active with low risk exposure.`,
        color: "text-accent",
        bg: "bg-accent/8",
      });
    }

    // Ensure minimum 3 insights with intelligent fallbacks (numeric + category + system-level).
    const stageSummary = `Inventory distribution is ${riskShare >= 35 ? "skewed towards risk" : "balanced"} with ${riskShare}% risk exposure.`;
    const fallbacks: { icon: typeof TrendingDown; text: string; color: string; bg: string }[] = [
      {
        icon: BarChart3,
        text: `Recovery opportunity: ₹${totals.recoveryOpportunity.toLocaleString("en-IN")} vs original value (pricing gap across current listings).`,
        color: "text-accent",
        bg: "bg-accent/8",
      },
      {
        icon: Sparkles,
        text: "Electronics typically depreciate faster due to technological upgrades. Tighten markdown timing to preserve recovery.",
        color: "text-accent",
        bg: "bg-accent/8",
      },
      {
        icon: AlertTriangle,
        text: "Fashion inventory is highly time-sensitive. Early liquidation reduces post-season discount pressure.",
        color: "text-warning",
        bg: "bg-warning/8",
      },
      {
        icon: BarChart3,
        text: stageSummary,
        color: "text-muted-foreground",
        bg: "bg-muted/40",
      },
    ];
    for (const fb of fallbacks) {
      if (insights.length >= 3) break;
      insights.push(fb);
    }

    // Keep the section compact: 3–5 cards
    return insights.slice(0, 5);
    return insights;
  }, [unsold, deadStock, atRisk, slowMoving, active, hasData, totals]);

  const recommendations = useMemo(() => {
    if (!hasData) return [];
    const recs: { title: string; desc: string }[] = [];

    if (deadStock.length > 0) {
      const pct = 45;
      recs.push({
        title: "Liquidate dead stock in 7–14 days",
        desc: `Apply ${pct}–${Math.min(60, pct + 10)}% markdown to clear dead stock quickly and free capital.`,
      });
    }

    if (atRisk.length > 0) {
      const close = atRisk.filter(p => p.lifecycleProgress >= 0.85).length;
      recs.push({
        title: "Reprice at-risk inventory this week",
        desc: close > 0
          ? `Reduce price by 20–28% for ${close} high-risk item${close !== 1 ? "s" : ""} to avoid crossing the lifecycle threshold.`
          : "Reduce price by 20–25% and add bundle offers to move at-risk inventory before it turns dead stock.",
      });
    }

    if (slowMoving.length > 0) {
      recs.push({
        title: "Align slow-moving pricing to demand",
        desc: "Reduce price by 12–18% and test a 10-day promotion window to improve turnover without deep cuts.",
      });
    }

    if (unsold.some(p => getCategoryLifecycleRange(p.category).category === "Electronics")) {
      recs.push({
        title: "Shift electronics pricing strategy",
        desc: "Electronics depreciate faster. Use earlier markdowns (10–15%) before items enter the at-risk band to preserve recovery.",
      });
    }

    // Ensure minimum 3 actionable recommendations with intelligent fallbacks.
    const fallbackRecs: { title: string; desc: string }[] = [
      { title: "Bundle slow movers with winners", desc: "Bundle 1 slow-moving SKU with 1 high-demand SKU. Target 15–25% blended margin." },
      { title: "Set a 30-day liquidation trigger", desc: "If an item stays ≥85% lifecycle progress for 30 days, move it to liquidation pricing automatically." },
      { title: "Reduce overstock exposure", desc: "Pause reorders for categories with rising at-risk share until sell-through stabilizes." },
      { title: "Track Value at Risk weekly", desc: "Review ₹ value in At Risk + Dead Stock every week to keep recovery predictable." },
    ];
    for (const fb of fallbackRecs) {
      if (recs.length >= 3) break;
      recs.push(fb);
    }

    // Keep the section compact: 3–5 cards
    return recs.slice(0, 5);

  }, [hasData, deadStock, atRisk, slowMoving, unsold]);

  if (!hasData) {
    return (
      <div className="space-y-8 max-w-5xl">
        <div className="page-header">
          <h1 className="page-title">Insights</h1>
          <p className="page-subtitle">Intelligence-driven recommendations</p>
        </div>
        <div className="premium-card p-6">
          <div className="flex flex-col items-center py-14 text-muted-foreground">
            <div className="w-14 h-14 rounded-2xl bg-muted flex items-center justify-center mb-4">
              <PackageOpen className="h-6 w-6" />
            </div>
            <p className="text-base font-medium text-foreground">No insights yet</p>
            <p className="text-sm mt-1">Add inventory items to see data-driven recommendations.</p>
          </div>
        </div>
      </div>
    );
  }

  const summaryStats = [
    { label: "Dead Stock Items", value: deadStock.length.toString(), accent: false },
    { label: "At Risk Items", value: atRisk.length.toString(), accent: false },
    { label: "Potential recovery", value: `₹${potentialRecovery.toLocaleString("en-IN")}`, accent: true },
  ];

  return (
    <div className="space-y-8 max-w-5xl">
      <div className="page-header">
        <h1 className="page-title">Insights</h1>
        <p className="page-subtitle">Based on {unsold.length} active item{unsold.length !== 1 ? "s" : ""} in your inventory</p>
      </div>

      {/* Summary stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        {summaryStats.map((s) => (
          <div key={s.label} className="premium-card p-6 text-center">
            <p className={`text-3xl font-bold tracking-tight ${s.accent ? "text-accent" : "text-foreground"}`}>{s.value}</p>
            <p className="text-sm text-muted-foreground mt-1.5">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Aging distribution chart */}
      <div className="premium-card p-7">
        <div className="flex items-center gap-2.5 mb-6">
          <div className="stat-icon-box bg-primary/10">
            <BarChart3 className="h-[18px] w-[18px] text-primary" />
          </div>
          <div>
            <h2 className="section-title">Inventory Status Distribution</h2>
            <p className="text-xs text-muted-foreground mt-0.5">Classification based on category-specific thresholds</p>
          </div>
        </div>
        <div className="flex items-end gap-6" style={{ height: "160px" }}>
          {agingBuckets.map((bucket) => {
            const pct = maxBucket > 0 ? (bucket.count / maxBucket) * 100 : 0;
            return (
              <div key={bucket.label} className="flex-1 flex flex-col items-center justify-end h-full gap-2">
                <span className="text-xs font-semibold text-foreground">{bucket.count}</span>
                <div
                  className={`${bucket.color} rounded-t-lg w-full transition-all duration-500`}
                  style={{ height: `${Math.max(pct, bucket.count > 0 ? 6 : 0)}%` }}
                />
                <span className="text-[11px] text-muted-foreground font-medium">{bucket.label}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Category analysis */}
      {categoryCards.length > 0 && (
        <div className="premium-card p-7">
          <div className="flex items-center gap-2.5 mb-6">
            <div className="stat-icon-box bg-primary/10">
              <BarChart3 className="h-[18px] w-[18px] text-primary" />
            </div>
            <div>
              <h2 className="section-title">Category Analysis</h2>
              <p className="text-xs text-muted-foreground mt-0.5">Industry context + your current risk signals</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {categoryCards.map((c) => (
              <div key={c.key} className="p-5 bg-muted/40 rounded-xl border border-muted">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-foreground">{c.title}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Depreciation: <span className="text-foreground font-medium">{c.depreciation}</span>
                    </p>
                  </div>
                  <Badge className="bg-muted text-muted-foreground border font-semibold text-[11px] px-2 py-0.5 shrink-0">
                    {c.counts.risk}/{c.counts.total} at risk
                  </Badge>
                </div>

                <div className="mt-3 space-y-2">
                  <p className="text-sm text-foreground leading-relaxed">{c.paragraphs[0]}</p>
                  <p className="text-sm text-foreground leading-relaxed">{c.paragraphs[1]}</p>
                  <p className="text-sm text-muted-foreground leading-relaxed">{c.dynamic}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Key insights */}
      <div className="premium-card p-8">
        <div className="flex items-center gap-2.5 mb-6">
          <div className="stat-icon-box bg-accent/10">
            <Lightbulb className="h-[18px] w-[18px] text-accent" />
          </div>
          <h2 className="section-title">Key Insights</h2>
        </div>
        <div className="grid grid-cols-1 gap-3">
          {dynamicInsights.map((insight, i) => (
            <div
              key={i}
              className="flex items-start gap-3.5 p-5 bg-muted/40 rounded-2xl shadow-sm hover:-translate-y-[2px] hover:shadow-md transition-all"
            >
              <div className={`stat-icon-box shrink-0 ${insight.bg} shadow-sm`}>
                <insight.icon className={`h-[18px] w-[18px] ${insight.color}`} />
              </div>
              <p className="text-sm text-foreground leading-relaxed pt-1.5">{insight.text}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Recommendations */}
      <div className="premium-card p-8">
        <div className="flex items-center gap-2.5 mb-6">
          <div className="stat-icon-box bg-warning/10">
            <Sparkles className="h-[18px] w-[18px] text-warning" />
          </div>
          <h2 className="section-title">Recommendations</h2>
        </div>
        <div className="grid grid-cols-1 gap-3">
          {recommendations.map((rec, i) => (
            <div
              key={i}
              className="flex items-start gap-3.5 p-5 bg-muted/40 rounded-2xl shadow-sm hover:-translate-y-[2px] hover:shadow-md transition-all"
            >
              <ArrowRight className="h-4 w-4 text-muted-foreground mt-1 shrink-0" />
              <div>
                <p className="text-sm font-semibold text-foreground">{rec.title}</p>
                <p className="text-sm text-muted-foreground mt-0.5 leading-relaxed">{rec.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
