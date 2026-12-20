import { describe, expect, it, vi } from "vitest";
import { buildInitialPayload } from "@/lib/payload";
import type { ScanResponse } from "@/lib/types";

const baseScan: ScanResponse = {
  amount: 250,
  date: "2026-05-01",
  vendor: "Grab",
  invoice_ref: "INV-01",
  product_name: "Delivery",
  category: "ค่าขนส่ง",
  channel: "LINE",
  description: "ค่าส่งของ",
  slip_url: "https://example.com/slip.jpg",
};

describe("lib/payload", () => {
  it("preserves valid expense category and scan fields", () => {
    const payload = buildInitialPayload(baseScan, "expense", "Alice");
    expect(payload).toEqual({
      amount: 250,
      date: "2026-05-01",
      category: "ค่าขนส่ง",
      channel: "LINE",
      vendor: "Grab",
      invoice_ref: "INV-01",
      product_name: "Delivery",
      description: "ค่าส่งของ",
      slip_url: "https://example.com/slip.jpg",
      created_by: "Alice",
    });
  });

  it("falls back to default expense category when scan category is unknown", () => {
    const payload = buildInitialPayload(
      { ...baseScan, category: "หมวดไม่มีอยู่จริง" },
      "expense",
      "Alice",
    );
    expect(payload.category).toBe("ค่าใช้จ่ายในการบริหาร");
  });

  it("uses income categories and falls back to first income category", () => {
    const validIncome = buildInitialPayload(
      { ...baseScan, category: "ยอดขาย Shopee" },
      "income",
      "Bob",
    );
    expect(validIncome.category).toBe("ยอดขาย Shopee");

    const fallbackIncome = buildInitialPayload(
      { ...baseScan, category: "ค่าขนส่ง" },
      "income",
      "Bob",
    );
    expect(fallbackIncome.category).toBe("ยอดขาย LINE");
  });

  it("fills safe defaults for missing amount, date, and channel", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-06-15T10:00:00Z"));
    try {
      const payload = buildInitialPayload(
        {
          ...baseScan,
          amount: 0,
          date: "",
          channel: "",
          vendor: "",
          invoice_ref: "",
          product_name: "",
          description: "",
          slip_url: "",
        },
        "expense",
        "Charlie",
      );
      expect(payload.amount).toBe(0);
      expect(payload.date).toBe("2026-06-15");
      expect(payload.channel).toBe("ทั่วไป");
      expect(payload.created_by).toBe("Charlie");
    } finally {
      vi.useRealTimers();
    }
  });
});
