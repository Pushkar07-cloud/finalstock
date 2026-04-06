import React, { createContext, useContext, useState, ReactNode } from "react";
import { getCategoryLifecycleRange, getInventoryStatus, getLifecycleProgress, InventoryStatus } from "@/lib/inventory-utils";

export interface Product {
  id: string;
  name: string;
  category: string;
  quantity: number;
  originalPrice: number;
  suggestedPrice: number;
  appliedDiscountPct: number; // 0..100 (stage-based; deterministic)
  discountReason: string;
  expectedResaleMarginPctRange: string; // e.g. "15–25%"
  daysUnsold: number;
  demandLevel: "Low" | "Medium" | "High";
  probabilityOfSale: number;
  recommendedAction: string;
  inventoryStatus: InventoryStatus;
  lifecycleMinDays: number;
  lifecycleMaxDays: number;
  lifecycleProgress: number; // 0..1 within lifecycle range
}

export interface Activity {
  id: string;
  message: string;
  timestamp: Date;
}

interface InventoryContextType {
  products: Product[];
  activities: Activity[];
  addProduct: (p: Omit<Product, "id" | "suggestedPrice" | "demandLevel" | "probabilityOfSale" | "recommendedAction" | "inventoryStatus" | "lifecycleMinDays" | "lifecycleMaxDays" | "lifecycleProgress">) => Product;
  buyProduct: (id: string) => void;
  sellProduct: (id: string, quantity: number, buyerType: "Retailer" | "Reseller" | "Wholesaler") => void;
  getCategoryLifecycleRange: (category: string) => { minDays: number; maxDays: number; category: string };
}

const InventoryContext = createContext<InventoryContextType | undefined>(undefined);

function roundToStep(amount: number, step = 50) {
  if (step <= 1) return Math.round(amount);
  return Math.round(amount / step) * step;
}

function clamp01(x: number) {
  return Math.max(0, Math.min(1, x));
}

function stageDiscountPct(status: InventoryStatus, lifecycleProgress: number, lifecycleCategory: string) {
  const p = clamp01(lifecycleProgress);
  const inStage = (min: number, max: number) => min + (max - min) * p;

  // Base ranges (per requirements)
  let min = 0;
  let max = 5;
  if (status === "Slow Moving") { min = 10; max = 20; }
  if (status === "At Risk") { min = 20; max = 35; }
  if (status === "Dead Stock") { min = 40; max = 60; }

  // Category nudges (small, deterministic; stays within allowed range)
  // - Fashion: time-sensitive → bias slightly higher within range when late
  // - Electronics: obsolescence → bias slightly higher within range
  const bias =
    lifecycleCategory === "Fashion" ? 0.12 :
      lifecycleCategory === "Electronics" ? 0.08 :
        0.0;

  const pct = min + (max - min) * clamp01(p + bias);

  // Keep to 0.5% granularity to avoid "random-looking" numbers.
  return Math.round(pct * 2) / 2;
}

function discountReasonFor(category: string, status: InventoryStatus) {
  if (status === "Dead Stock") return "Overstock clearance";
  if (category === "Fashion") return "End-of-season stock";
  if (category === "Electronics") return "Model upgrade clearance";
  if (status === "At Risk") return "Overstock clearance";
  return "Pricing refresh";
}

function expectedMarginRangeFor(status: InventoryStatus) {
  if (status === "Active") return "10–15%";
  if (status === "Slow Moving") return "15–25%";
  if (status === "At Risk") return "20–30%";
  return "25–35%";
}

function analyzeProduct(p: { originalPrice: number; daysUnsold: number; category: string }) {
  const range = getCategoryLifecycleRange(p.category);
  const inventoryStatus = getInventoryStatus(p.daysUnsold, p.category);
  const lifecycleProgress = getLifecycleProgress(p.daysUnsold, p.category);
  const pctProgress = lifecycleProgress * 100;

  const appliedDiscountPct = stageDiscountPct(inventoryStatus, lifecycleProgress, range.category);
  const discount = appliedDiscountPct / 100;
  let demandLevel: Product["demandLevel"] = "High";
  let probability = 85;
  let action = "Hold";

  if (inventoryStatus === "Dead Stock") {
    demandLevel = "Low";
    probability = 15;
    action = "Liquidate";
  } else if (inventoryStatus === "At Risk") {
    demandLevel = "Low";
    probability = 35;
    action = "Bundle";
  } else if (inventoryStatus === "Slow Moving") {
    demandLevel = "Medium";
    probability = 60;
    action = "Discount";
  } else {
    demandLevel = "High";
    probability = 85;
    action = "Hold";
  }

  if (range.category === "Fashion" && pctProgress > 80) {
    probability = Math.max(probability - 15, 10);
  }

  if (range.category === "Electronics" && pctProgress > 90) {
    probability = Math.max(probability - 10, 12);
  }

  const suggested = roundToStep(p.originalPrice * (1 - discount), 50);

  return {
    suggestedPrice: suggested,
    appliedDiscountPct,
    discountReason: discountReasonFor(range.category, inventoryStatus),
    expectedResaleMarginPctRange: expectedMarginRangeFor(inventoryStatus),
    demandLevel,
    probabilityOfSale: Math.min(probability, 95),
    recommendedAction: action,
    inventoryStatus,
    lifecycleMinDays: range.minDays,
    lifecycleMaxDays: range.maxDays,
    lifecycleProgress,
  };
}

export function InventoryProvider({ children }: { children: ReactNode }) {
  const [products, setProducts] = useState<Product[]>([]);
  const [activities, setActivities] = useState<Activity[]>([]);

  const addActivity = (message: string) => {
    setActivities(prev => [{ id: crypto.randomUUID(), message, timestamp: new Date() }, ...prev]);
  };

  const addProduct = (p: Omit<Product, "id" | "suggestedPrice" | "demandLevel" | "probabilityOfSale" | "recommendedAction" | "inventoryStatus" | "lifecycleMinDays" | "lifecycleMaxDays" | "lifecycleProgress">) => {
    const analysis = analyzeProduct(p);
    const newProduct: Product = { ...p, ...analysis, id: crypto.randomUUID() };
    setProducts(prev => [...prev, newProduct]);
    addActivity(`"${p.name}" listed — ${analysis.inventoryStatus} status, suggested at ₹${analysis.suggestedPrice}`);
    return newProduct;
  };

  const buyProduct = (id: string) => {
    setProducts(prev => prev.map(p => {
      if (p.id !== id) return p;
      const newQty = p.quantity - 1;
      return { ...p, quantity: newQty };
    }));
    const product = products.find(p => p.id === id);
    if (product) addActivity(`"${product.name}" sold for ₹${product.suggestedPrice}`);
  };

  const sellProduct = (id: string, quantity: number, buyerType: "Retailer" | "Reseller" | "Wholesaler") => {
    const product = products.find(p => p.id === id);
    if (!product || quantity <= 0) return;
    const qty = Math.min(quantity, product.quantity);
    setProducts(prev => prev.map(p => {
      if (p.id !== id) return p;
      return { ...p, quantity: Math.max(0, p.quantity - qty) };
    }));
    addActivity(`"${product.name}" request accepted — ${buyerType} bought ${qty} unit${qty !== 1 ? "s" : ""} at ₹${product.suggestedPrice}`);
  };

  return (
    <InventoryContext.Provider value={{ products, activities, addProduct, buyProduct, sellProduct, getCategoryLifecycleRange }}>
      {children}
    </InventoryContext.Provider>
  );
}

export const useInventory = () => {
  const ctx = useContext(InventoryContext);
  if (!ctx) throw new Error("useInventory must be used within InventoryProvider");
  return ctx;
};
