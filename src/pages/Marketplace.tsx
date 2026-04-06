import { useInventory } from "@/context/InventoryContext";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PackageOpen, UserCheck, X, Check, Handshake, Tag, TrendingUp, Package, ShieldCheck } from "lucide-react";
import { useMemo, useState } from "react";
import { getLifecycleInfoText, getStatusColor } from "@/lib/inventory-utils";
import { Progress } from "@/components/ui/progress";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";

type BuyerType = "Retailer" | "Reseller" | "Wholesaler";
type IncomingRequest = {
  id: string;
  productId: string;
  productName: string;
  buyerType: BuyerType;
  quantity: number;
  offeredUnitPrice: number;
  note: string;
};

type DemoListing = {
  id: string;
  name: string;
  category: "Electronics" | "Fashion" | "Furniture" | "FMCG" | "Industrial";
  quantity: number;
  unitOriginal: number;
  unitOffered: number;
  badge: "Bulk Deal" | "High Margin Opportunity" | "Fast Moving Category";
  discountReason: string;
  expectedResaleMarginPctRange: string;
};

const DEMO_LISTINGS: DemoListing[] = [
  {
    id: "mkt-1",
    name: "LED Panel Lights (Pack of 50)",
    category: "Electronics",
    quantity: 50,
    unitOriginal: 900,
    unitOffered: 650,
    badge: "Bulk Deal",
    discountReason: "Model upgrade stock",
    expectedResaleMarginPctRange: "15–25%",
  },
  {
    id: "mkt-2",
    name: "Cotton T-Shirts (Bulk Lot)",
    category: "Fashion",
    quantity: 200,
    unitOriginal: 300,
    unitOffered: 220,
    badge: "High Margin Opportunity",
    discountReason: "Seasonal surplus",
    expectedResaleMarginPctRange: "20–30%",
  },
  {
    id: "mkt-3",
    name: "Office Chairs (Ergonomic)",
    category: "Furniture",
    quantity: 30,
    unitOriginal: 5000,
    unitOffered: 3800,
    badge: "Bulk Deal",
    discountReason: "Overstock clearance",
    expectedResaleMarginPctRange: "15–25%",
  },
  {
    id: "mkt-4",
    name: "Plastic Storage Containers (Bulk)",
    category: "FMCG",
    quantity: 300,
    unitOriginal: 120,
    unitOffered: 85,
    badge: "Fast Moving Category",
    discountReason: "Bulk liquidation",
    expectedResaleMarginPctRange: "12–20%",
  },
  {
    id: "mkt-5",
    name: "Wireless Earbuds (Lot of 100)",
    category: "Electronics",
    quantity: 100,
    unitOriginal: 1500,
    unitOffered: 1050,
    badge: "High Margin Opportunity",
    discountReason: "Model upgrade stock",
    expectedResaleMarginPctRange: "15–25%",
  },
  {
    id: "mkt-6",
    name: "Mixer Grinders (Lot of 20)",
    category: "Electronics",
    quantity: 20,
    unitOriginal: 2500,
    unitOffered: 1900,
    badge: "Bulk Deal",
    discountReason: "Overstock clearance",
    expectedResaleMarginPctRange: "12–20%",
  },
  {
    id: "mkt-7",
    name: "Printed Corrugated Boxes (Bundle)",
    category: "Industrial",
    quantity: 500,
    unitOriginal: 40,
    unitOffered: 28,
    badge: "Bulk Deal",
    discountReason: "Overstock clearance",
    expectedResaleMarginPctRange: "10–18%",
  },
  {
    id: "mkt-8",
    name: "Packaged Snacks (Mixed Cartons)",
    category: "FMCG",
    quantity: 120,
    unitOriginal: 80,
    unitOffered: 68,
    badge: "Fast Moving Category",
    discountReason: "Overstock clearance",
    expectedResaleMarginPctRange: "12–20%",
  },
];

function pctOff(unitOriginal: number, unitOffered: number) {
  if (unitOriginal <= 0) return 0;
  return Math.round(((unitOriginal - unitOffered) / unitOriginal) * 100);
}

function inRange(x: number, min: number, max: number) {
  return x >= min && x <= max;
}

function stageLabelFromDiscount(discountPct: number) {
  if (inRange(discountPct, 0, 5)) return "Active";
  if (inRange(discountPct, 10, 20)) return "Slow Moving";
  if (inRange(discountPct, 20, 35)) return "At Risk";
  if (inRange(discountPct, 35, 60)) return "Dead Stock";
  return "At Risk";
}

function hashToUnit(seed: string) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  // 0..1
  return ((h >>> 0) % 1000) / 1000;
}

function chooseBuyerTypes(availableQty: number): BuyerType[] {
  if (availableQty >= 80) return ["Wholesaler", "Reseller"];
  if (availableQty >= 30) return ["Reseller", "Retailer"];
  return ["Retailer", "Reseller"];
}

function makeRequestQuantities(availableQty: number, seed: number) {
  if (availableQty <= 1) return [1];
  if (availableQty <= 3) return [Math.max(1, availableQty - 1)];
  const base = Math.max(1, Math.floor(availableQty * (0.22 + seed * 0.10)));
  const first = Math.min(base, availableQty - 1);
  const second = Math.min(Math.max(1, Math.floor(availableQty * (0.35 + seed * 0.12))), availableQty - first);
  if (second <= 0) return [first];
  return [first, second];
}

export default function Marketplace() {
  const { products, sellProduct } = useInventory();
  const [dismissedRequests, setDismissedRequests] = useState<string[]>([]);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [justRequested, setJustRequested] = useState<string | null>(null);

  const myListings = products.filter(p => p.quantity > 0);
  const confirmListing = DEMO_LISTINGS.find(l => l.id === confirmId) ?? null;
  const generatedRequests = useMemo<IncomingRequest[]>(() => {
    const requests: IncomingRequest[] = [];
    for (const p of myListings) {
      const seed = hashToUnit(p.id + p.name);
      const buyerTypes = chooseBuyerTypes(p.quantity);
      const qtys = makeRequestQuantities(p.quantity, seed);
      const offerFactor = 0.92 + seed * 0.05; // 92%..97% of suggested price
      const offeredUnitPrice = Math.max(1, Math.round(p.suggestedPrice * offerFactor));

      qtys.forEach((q, i) => {
        const bt = buyerTypes[i] ?? buyerTypes[0];
        requests.push({
          id: `req-${p.id}-${i}`,
          productId: p.id,
          productName: p.name,
          buyerType: bt,
          quantity: Math.min(q, p.quantity),
          offeredUnitPrice,
          note: "Negotiation possible",
        });
      });
    }
    return requests;
  }, [myListings]);

  const visibleRequests = generatedRequests.filter(r => !dismissedRequests.includes(r.id));

  const handleRequestDeal = () => {
    if (!confirmId) return;
    setJustRequested(confirmId);
    setConfirmId(null);
    setTimeout(() => setJustRequested(null), 1800);
  };

  return (
    <div className="space-y-8 max-w-6xl">
      <div className="page-header">
        <h1 className="page-title">Marketplace</h1>
        <p className="page-subtitle">Requests are generated from your real listings</p>
      </div>

      <Tabs defaultValue="my-listings" className="w-full">
        <TabsList className="h-11 p-1 bg-muted/60 rounded-xl gap-1">
          <TabsTrigger value="my-listings" className="rounded-lg px-5 py-2 text-[13px] font-semibold data-[state=active]:bg-card data-[state=active]:shadow-sm">
            My Listings
          </TabsTrigger>
          <TabsTrigger value="buy" className="rounded-lg px-5 py-2 text-[13px] font-semibold data-[state=active]:bg-card data-[state=active]:shadow-sm">
            Buy Inventory
          </TabsTrigger>
        </TabsList>

        {/* ── My Listings ── */}
        <TabsContent value="my-listings" className="mt-6 space-y-8">
          <div>
            <p className="text-xs text-muted-foreground mb-5 font-medium uppercase tracking-wider">Your inventory listed for liquidation</p>
            {myListings.length === 0 ? (
              <div className="premium-card p-6">
                <div className="flex flex-col items-center py-14 text-muted-foreground">
                  <div className="w-14 h-14 rounded-2xl bg-muted flex items-center justify-center mb-4">
                    <PackageOpen className="h-6 w-6" />
                  </div>
                  <p className="text-base font-medium text-foreground">No items listed yet</p>
                  <p className="text-sm mt-1">Add inventory to list items on the marketplace.</p>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {myListings.map((p) => {
                  return (
                    <div key={p.id} className="premium-card p-6 flex flex-col min-h-[200px]">
                      <div className="flex items-start justify-between gap-3 mb-4">
                        <div className="min-w-0">
                          <p className="font-bold text-foreground text-[15px] leading-snug">{p.name}</p>
                          <p className="text-xs text-muted-foreground mt-1.5">{p.category} · {p.quantity} unit{p.quantity !== 1 ? "s" : ""}</p>
                        </div>
                        <Badge className={`${getStatusColor(p.inventoryStatus)} gap-1 font-semibold text-[11px] px-2 py-0.5 shrink-0`}>
                          {p.inventoryStatus}
                        </Badge>
                      </div>
                      <div className="mb-4">
                        <p className="text-[11px] text-muted-foreground">{getLifecycleInfoText(p.category)}</p>
                        <div className="flex items-center justify-between mt-2 text-[11px] text-muted-foreground">
                          <span>Progress</span>
                          <span className="font-medium text-foreground">{Math.round(p.lifecycleProgress * 100)}%</span>
                        </div>
                        <Progress value={p.lifecycleProgress * 100} className="h-2 mt-2" />
                      </div>
                      <div className="mt-auto">
                        <div className="flex items-baseline gap-2.5">
                          <span className="text-2xl font-bold text-foreground tracking-tight">₹{p.suggestedPrice.toLocaleString("en-IN")}</span>
                          <span className="text-sm text-muted-foreground line-through">₹{p.originalPrice.toLocaleString("en-IN")}</span>
                        </div>
                        <div className="flex flex-wrap items-center gap-2 mt-2">
                          <Badge className="bg-accent/10 text-accent border-0 font-semibold text-xs">{p.appliedDiscountPct}% off</Badge>
                          <span className="text-xs text-muted-foreground">{p.discountReason}</span>
                        </div>
                        <p className="text-[11px] text-muted-foreground mt-2">
                          Expected resale margin: <span className="text-foreground font-medium">{p.expectedResaleMarginPctRange}</span>
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Incoming Requests */}
          {myListings.length > 0 && visibleRequests.length > 0 && (
            <div>
              <div className="flex items-center gap-2.5 mb-4">
                <div className="stat-icon-box bg-primary/10">
                  <UserCheck className="h-[18px] w-[18px] text-primary" />
                </div>
                <div>
                  <h2 className="section-title">Incoming Requests</h2>
                  <p className="text-xs text-muted-foreground mt-0.5">Based on current quantities and pricing</p>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {visibleRequests.map((req) => (
                  <div key={req.id} className="premium-card p-5 flex items-center gap-4">
                    <div className="w-10 h-10 rounded-xl bg-primary/8 flex items-center justify-center shrink-0">
                      <Handshake className="h-4 w-4 text-primary" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-foreground">{req.buyerType}</p>
                      <p className="text-xs text-muted-foreground mt-0.5 truncate">
                        <span className="text-foreground/90 font-medium">{req.productName}</span>
                        {" · "}
                        Wants <span className="text-foreground font-semibold">{req.quantity}</span> unit{req.quantity !== 1 ? "s" : ""}
                      </p>
                      <p className="text-xs text-muted-foreground mt-1">
                        Offered{" "}
                        <span className="text-foreground font-semibold">₹{req.offeredUnitPrice.toLocaleString("en-IN")}</span>
                        {" "}per unit · {req.note}
                      </p>
                    </div>
                    <div className="flex gap-2 shrink-0">
                      <Button
                        size="sm"
                        className="h-8 rounded-lg text-xs font-semibold px-3 gap-1"
                        onClick={() => {
                          sellProduct(req.productId, req.quantity, req.buyerType);
                          setDismissedRequests(prev => [...prev, req.id]);
                        }}
                      >
                        <Check className="h-3.5 w-3.5" /> Accept
                      </Button>
                      <Button size="sm" variant="outline" className="h-8 rounded-lg text-xs px-3 gap-1" onClick={() => setDismissedRequests(prev => [...prev, req.id])}>
                        <X className="h-3.5 w-3.5" /> Reject
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </TabsContent>

        {/* ── Buy Inventory ── */}
        <TabsContent value="buy" className="mt-6">
          <div className="flex items-start justify-between gap-4 mb-5">
            <div>
              <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider">
                Live marketplace listings from verified businesses (demo data)
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                Sample listings shown for demonstration purposes
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {DEMO_LISTINGS.slice(0, 8).map((item) => {
              const totalOriginal = item.unitOriginal * item.quantity;
              const totalOffered = item.unitOffered * item.quantity;
              const discount = pctOff(item.unitOriginal, item.unitOffered);
              const stage = stageLabelFromDiscount(discount);
              const badgeStyle =
                item.badge === "Bulk Deal"
                  ? "bg-primary/10 text-primary"
                  : item.badge === "High Margin Opportunity"
                    ? "bg-accent/15 text-accent"
                    : "bg-warning/10 text-warning";
              return (
                <div key={item.id} className="premium-card p-6 flex flex-col min-h-[260px]">
                  <div className="flex items-start justify-between gap-3 mb-4">
                    <div className="min-w-0">
                      <p className="font-bold text-foreground text-[15px] leading-snug">{item.name}</p>
                      <p className="text-xs text-muted-foreground mt-1.5">
                        {item.category} · {item.quantity} unit{item.quantity !== 1 ? "s" : ""}
                      </p>
                    </div>
                    <div className="flex flex-col items-end gap-1 shrink-0">
                      <Badge className="border-0 font-semibold text-[11px] gap-1 px-2 py-0.5 bg-muted text-muted-foreground">
                        <ShieldCheck className="h-3 w-3" />
                        Verified Business Seller
                      </Badge>
                      <Badge className={`border-0 font-semibold text-[11px] gap-1 px-2 py-0.5 ${badgeStyle}`}>
                        {item.badge === "Bulk Deal" ? <Package className="h-3 w-3" /> : <TrendingUp className="h-3 w-3" />}
                        {item.badge}
                      </Badge>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <div>
                      <div className="flex items-end justify-between gap-3">
                        <div>
                          <p className="text-[11px] text-muted-foreground">Price per unit</p>
                          <div className="flex items-baseline gap-2">
                            <span className="text-2xl font-bold text-foreground tracking-tight">₹{item.unitOffered.toLocaleString("en-IN")}</span>
                            <span className="text-sm text-muted-foreground line-through">₹{item.unitOriginal.toLocaleString("en-IN")}</span>
                          </div>
                        </div>
                        <Badge className="bg-accent/10 text-accent border-0 font-semibold text-xs">{discount}% off</Badge>
                      </div>
                      <div className="flex items-center gap-2 mt-2">
                        <Badge className="bg-muted text-muted-foreground border font-semibold text-[11px] px-2 py-0.5">Stage: {stage}</Badge>
                        <span className="text-xs text-muted-foreground">{item.discountReason}</span>
                      </div>
                      <div className="grid grid-cols-2 gap-3 mt-3">
                        <div className="p-3 rounded-2xl bg-muted/40">
                          <p className="text-[11px] text-muted-foreground">Total deal value</p>
                          <p className="text-sm font-semibold text-foreground mt-0.5">₹{totalOffered.toLocaleString("en-IN")}</p>
                        </div>
                        <div className="p-3 rounded-2xl bg-muted/40">
                          <p className="text-[11px] text-muted-foreground">You save</p>
                          <p className="text-sm font-semibold text-foreground mt-0.5">₹{(totalOriginal - totalOffered).toLocaleString("en-IN")}</p>
                        </div>
                      </div>
                      <p className="text-[11px] text-muted-foreground mt-2">
                        Expected resale margin: <span className="text-foreground font-medium">{item.expectedResaleMarginPctRange}</span>
                      </p>
                    </div>

                    {justRequested === item.id ? (
                      <Button disabled className="w-full h-10 rounded-xl text-[13px]">
                        <Tag className="h-4 w-4 mr-1.5" />Connection Requested
                      </Button>
                    ) : (
                      <Button className="w-full h-10 rounded-xl font-semibold text-[13px]" onClick={() => setConfirmId(item.id)}>
                        Connect
                      </Button>
                    )}
                    <p className="text-[11px] text-muted-foreground leading-relaxed">
                      StockXit executive will connect both parties to ensure secure and smooth transaction
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </TabsContent>
      </Tabs>

      <Dialog open={!!confirmId} onOpenChange={() => setConfirmId(null)}>
        <DialogContent className="rounded-2xl">
          <DialogHeader>
            <DialogTitle>Connect with seller</DialogTitle>
            <DialogDescription>
              Connect for <strong>{confirmListing?.quantity} units</strong> of <strong>{confirmListing?.name}</strong>.
              <div className="text-xs text-muted-foreground mt-2 flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5" />
                Verified Business Seller · Executive-assisted flow
              </div>
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmId(null)} className="rounded-xl">Cancel</Button>
            <Button onClick={handleRequestDeal} className="rounded-xl">Confirm</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
