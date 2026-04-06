import { describe, it, expect } from "vitest";
import { getInventoryStatus, getLifecycleProgress } from "@/lib/inventory-utils";

describe("category lifecycle classification", () => {
  it("Electronics (180–365): required boundaries", () => {
    expect(getInventoryStatus(100, "Electronics")).toBe("Active");
    expect(getInventoryStatus(200, "Electronics")).not.toBe("Dead Stock");
    expect(getInventoryStatus(200, "Electronics")).toBe("Slow Moving");
    expect(getInventoryStatus(365, "Electronics")).toBe("At Risk");
    expect(getInventoryStatus(400, "Electronics")).toBe("Dead Stock");
  });

  it("Fashion (30–90): required boundaries", () => {
    expect(getInventoryStatus(20, "Fashion")).toBe("Active");
    expect(getInventoryStatus(50, "Fashion")).toBe("Slow Moving");
    expect(getInventoryStatus(80, "Fashion")).toBe("At Risk");
    expect(getInventoryStatus(100, "Fashion")).toBe("Dead Stock");
  });

  it("progress is 0 below min, clamped 0..1", () => {
    expect(getLifecycleProgress(10, "Fashion")).toBe(0);
    expect(getLifecycleProgress(30, "Fashion")).toBe(0);
    expect(getLifecycleProgress(90, "Fashion")).toBe(1);
    expect(getLifecycleProgress(100, "Fashion")).toBe(1);
  });
});

