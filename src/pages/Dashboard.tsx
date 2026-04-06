import { useInventory } from "@/context/InventoryContext";
import { IndianRupee, PackageX, TrendingDown, Activity, PackageOpen } from "lucide-react";

export default function Dashboard() {
  const { products, activities } = useInventory();

  const unsold = products.filter(p => p.quantity > 0);
  const totalValue = products.reduce((s, p) => s + p.originalPrice * p.quantity, 0);
  const deadStock = unsold.filter(p => p.inventoryStatus === "Dead Stock");
  const atRisk = unsold.filter(p => p.inventoryStatus === "At Risk");
  const deadStockValue = deadStock.reduce((s, p) => s + p.originalPrice * p.quantity, 0);
  const unsoldPct = totalValue > 0 ? Math.round((deadStockValue / totalValue) * 100) : 0;

  const stats = [
    { label: "Total Inventory Value", value: `₹${totalValue.toLocaleString("en-IN")}`, icon: IndianRupee, iconBg: "bg-primary/10", iconColor: "text-primary" },
    { label: "Dead Stock Items", value: deadStock.length.toString(), icon: PackageX, iconBg: "bg-destructive/10", iconColor: "text-destructive" },
    { label: "At Risk Items", value: atRisk.length.toString(), icon: TrendingDown, iconBg: "bg-warning/10", iconColor: "text-warning" },
    { label: "Active Listings", value: unsold.length.toString(), icon: Activity, iconBg: "bg-accent/10", iconColor: "text-accent" },
  ];

  return (
    <div className="space-y-8 max-w-6xl">
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <p className="page-subtitle">Overview of your inventory health</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {stats.map((s) => (
          <div key={s.label} className="premium-card p-6">
            <div className="flex items-start justify-between mb-4">
              <p className="text-[13px] font-medium text-muted-foreground">{s.label}</p>
              <div className={`stat-icon-box ${s.iconBg}`}>
                <s.icon className={`h-[18px] w-[18px] ${s.iconColor}`} />
              </div>
            </div>
            <p className="text-[28px] font-bold text-foreground tracking-tight leading-none">{s.value}</p>
          </div>
        ))}
      </div>

      <div className="premium-card p-6">
        <h2 className="section-title mb-5">Recent Activity</h2>
        {activities.length === 0 ? (
          <div className="flex flex-col items-center py-12 text-muted-foreground">
            <div className="w-12 h-12 rounded-2xl bg-muted flex items-center justify-center mb-3">
              <PackageOpen className="h-5 w-5" />
            </div>
            <p className="text-sm font-medium text-foreground">No activity yet</p>
            <p className="text-xs mt-1">Add inventory to get started.</p>
          </div>
        ) : (
          <ul className="space-y-1">
            {activities.slice(0, 8).map((a) => (
              <li key={a.id} className="flex items-center gap-3 text-sm py-2.5 px-3 rounded-xl hover:bg-muted/50 transition-colors">
                <div className="w-2 h-2 rounded-full bg-accent shrink-0" />
                <span className="text-foreground flex-1">{a.message}</span>
                <span className="text-muted-foreground text-xs shrink-0">
                  {a.timestamp.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
