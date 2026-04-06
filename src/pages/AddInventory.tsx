import { useState } from "react";
import { useInventory, Product } from "@/context/InventoryContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { TrendingUp, Target, ChartBar as BarChart3, Zap, Package, Info } from "lucide-react";
import { getCategoryDescription, getLifecycleInfoText, getStatusColor } from "@/lib/inventory-utils";
import { Progress } from "@/components/ui/progress";

const CATEGORIES = ["Fashion", "FMCG", "Electronics", "Furniture", "Industrial"];

export default function AddInventory() {
  const { addProduct, getCategoryLifecycleRange } = useInventory();
  const [form, setForm] = useState({ name: "", category: "", quantity: "", originalPrice: "", daysUnsold: "" });
  const [result, setResult] = useState<Product | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const product = addProduct({
      name: form.name,
      category: form.category,
      quantity: Number(form.quantity),
      originalPrice: Number(form.originalPrice),
      daysUnsold: Number(form.daysUnsold),
    });
    setResult(product);
    setForm({ name: "", category: "", quantity: "", originalPrice: "", daysUnsold: "" });
  };

  const demandColor = (d: string) =>
    d === "High" ? "bg-accent/15 text-accent border-0" :
    d === "Medium" ? "bg-warning/15 text-warning border-0" :
    "bg-destructive/15 text-destructive border-0";

  const statusColor = (status: string) =>
    getStatusColor(status as Product["inventoryStatus"]);

  return (
    <div className="space-y-8 max-w-2xl mx-auto">
      <div className="page-header text-center">
        <h1 className="page-title">Add Inventory</h1>
        <p className="page-subtitle">Add inventory for liquidation and intelligent pricing analysis</p>
      </div>

      <div className="premium-card p-8">
        <h2 className="section-title mb-6">Product Details</h2>
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="space-y-1.5">
            <Label className="text-sm font-medium">Product Name</Label>
            <Input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} required placeholder="e.g. Wireless Earbuds" className="h-11 rounded-xl" />
          </div>
          <div className="space-y-1.5">
            <Label className="text-sm font-medium">Category</Label>
            <Select value={form.category} onValueChange={v => setForm(f => ({ ...f, category: v }))}>
              <SelectTrigger className="h-11 rounded-xl"><SelectValue placeholder="Select category" /></SelectTrigger>
              <SelectContent className="rounded-xl">
                {CATEGORIES.map(c => (
                  <SelectItem key={c} value={c}>
                    <div className="flex items-center justify-between w-full">
                      <span>{c}</span>
                      <span className="text-xs text-muted-foreground ml-3">
                        {(() => {
                          const r = getCategoryLifecycleRange(c);
                          return `${r.minDays}–${r.maxDays}d`;
                        })()}
                      </span>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {form.category && (
              <p className="text-xs text-muted-foreground flex items-center gap-1.5 mt-1">
                <Info className="h-3.5 w-3.5" />
                {getCategoryDescription(form.category)}
              </p>
            )}
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label className="text-sm font-medium">Quantity</Label>
              <Input type="number" min="1" value={form.quantity} onChange={e => setForm(f => ({ ...f, quantity: e.target.value }))} required className="h-11 rounded-xl" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-sm font-medium">Original Price (₹)</Label>
              <Input type="number" min="1" value={form.originalPrice} onChange={e => setForm(f => ({ ...f, originalPrice: e.target.value }))} required className="h-11 rounded-xl" />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label className="text-sm font-medium">Days Unsold</Label>
            <Input type="number" min="0" value={form.daysUnsold} onChange={e => setForm(f => ({ ...f, daysUnsold: e.target.value }))} required className="h-11 rounded-xl" />
          </div>
          <Button type="submit" className="w-full h-11 rounded-xl font-semibold" disabled={!form.category}>
            Analyze & List
          </Button>
        </form>
      </div>

      {result && (
        <div className="premium-card p-8 border border-accent/20">
          <div className="flex items-center gap-2.5 mb-6">
            <div className="stat-icon-box bg-accent/10">
              <Zap className="h-[18px] w-[18px] text-accent" />
            </div>
            <div className="flex-1">
              <h2 className="section-title">Analysis Result</h2>
              <p className="text-xs text-muted-foreground mt-0.5">{result.name}</p>
            </div>
            <Badge className={`${statusColor(result.inventoryStatus)} font-semibold`}>
              {result.inventoryStatus}
            </Badge>
          </div>

          <div className="mb-5 p-3 bg-muted/30 rounded-lg border border-muted">
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Package className="h-3.5 w-3.5" />
              <span>
                <strong className="text-foreground">{getLifecycleInfoText(result.category)}</strong>
                {" · "}
                {result.daysUnsold} days unsold ({Math.round(result.lifecycleProgress * 100)}% progress)
              </span>
            </div>
          </div>

          <div className="mb-6">
            <div className="flex items-center justify-between text-xs text-muted-foreground mb-2">
              <span>Lifecycle progress</span>
              <span className="font-medium text-foreground">{Math.round(result.lifecycleProgress * 100)}%</span>
            </div>
            <Progress value={result.lifecycleProgress * 100} className="h-2" />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="p-4 bg-muted/50 rounded-xl">
              <div className="flex items-center gap-2 text-muted-foreground text-xs mb-2">
                <TrendingUp className="h-3.5 w-3.5" />
                <span>Suggested Price</span>
              </div>
              <p className="text-2xl font-bold text-foreground tracking-tight">₹{result.suggestedPrice.toLocaleString("en-IN")}</p>
              <p className="text-xs text-muted-foreground mt-1">
                <span className="font-medium text-foreground">{result.appliedDiscountPct}%</span> off · {result.discountReason}
              </p>
            </div>
            <div className="p-4 bg-muted/50 rounded-xl">
              <div className="flex items-center gap-2 text-muted-foreground text-xs mb-2">
                <Target className="h-3.5 w-3.5" />
                <span>Demand Level</span>
              </div>
              <Badge className={`mt-1 ${demandColor(result.demandLevel)} font-semibold`}>{result.demandLevel}</Badge>
            </div>
            <div className="p-4 bg-muted/50 rounded-xl">
              <div className="flex items-center gap-2 text-muted-foreground text-xs mb-2">
                <BarChart3 className="h-3.5 w-3.5" />
                <span>Sale Probability</span>
              </div>
              <p className="text-2xl font-bold text-foreground tracking-tight">{result.probabilityOfSale}%</p>
            </div>
            <div className="p-4 bg-muted/50 rounded-xl">
              <div className="flex items-center gap-2 text-muted-foreground text-xs mb-2">
                <Zap className="h-3.5 w-3.5" />
                <span>Recommended Action</span>
              </div>
              <p className="text-lg font-bold text-foreground">{result.recommendedAction}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
