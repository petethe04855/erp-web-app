import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useUploadQueue } from "@/lib/useUploadQueue";
import type { CreateExpensePayload, ExpenseRecord, ScanResponse } from "@/lib/types";

const sampleScan: ScanResponse = {
  amount: 120,
  date: "2026-05-01",
  vendor: "Cafe",
  invoice_ref: "R-1",
  product_name: "Coffee",
  category: "ค่าใช้จ่ายในการบริหาร",
  channel: "ทั่วไป",
  description: "",
  slip_url: "https://example.com/1.png",
};

const sampleRecord: ExpenseRecord = {
  id: 1,
  code: "EXP-001",
  date: "2026-05-01",
  category: "ค่าใช้จ่ายในการบริหาร",
  channel: "ทั่วไป",
  amount: 120,
  product_name: "Coffee",
  created_at: "2026-05-01T00:00:00Z",
};

describe("lib/useUploadQueue", () => {
  beforeEach(() => {
    vi.stubGlobal("URL", {
      createObjectURL: vi.fn(() => "blob:mock-url"),
      revokeObjectURL: vi.fn(),
    });
  });

  it("scans added files sequentially and moves them to review", async () => {
    const scanFn = vi.fn().mockResolvedValue(sampleScan);
    const createFn = vi.fn().mockResolvedValue(sampleRecord);
    const onScanned = vi.fn();

    const { result } = renderHook(() =>
      useUploadQueue({
        scanFn,
        createFn,
        buildPayload: (scan) => ({
          amount: scan.amount,
          date: scan.date,
          category: scan.category,
          channel: scan.channel,
          product_name: scan.product_name,
        }),
        scanErrorText: "สแกนไม่สำเร็จ",
        saveErrorText: "บันทึกไม่สำเร็จ",
        onScanned,
      }),
    );

    const file = new File(["img"], "slip.png", { type: "image/png" });
    act(() => {
      result.current.addFiles([file]);
    });

    await waitFor(() => {
      expect(result.current.items).toHaveLength(1);
      expect(result.current.items[0].status).toBe("review");
    });

    expect(scanFn).toHaveBeenCalledTimes(1);
    expect(onScanned).toHaveBeenCalledTimes(1);
    expect(result.current.reviewCount).toBe(1);
  });

  it("handles scan error and allows retry", async () => {
    const scanFn = vi
      .fn()
      .mockRejectedValueOnce(new Error("AI timeout"))
      .mockResolvedValueOnce(sampleScan);
    const createFn = vi.fn().mockResolvedValue(sampleRecord);

    const { result } = renderHook(() =>
      useUploadQueue({
        scanFn,
        createFn,
        buildPayload: (scan) => ({
          amount: scan.amount,
          date: scan.date,
          category: scan.category,
          channel: scan.channel,
          product_name: scan.product_name,
        }),
        scanErrorText: "สแกนไม่สำเร็จ",
        saveErrorText: "บันทึกไม่สำเร็จ",
      }),
    );

    act(() => {
      result.current.addFiles([new File(["img"], "slip.png", { type: "image/png" })]);
    });

    await waitFor(() => {
      expect(result.current.items[0]?.status).toBe("error");
    });
    expect(result.current.items[0].error).toBe("AI timeout");

    act(() => {
      result.current.retry(result.current.items[0].id);
    });

    await waitFor(() => {
      expect(result.current.items[0]?.status).toBe("review");
    });
    expect(scanFn).toHaveBeenCalledTimes(2);
  });

  it("uses edited draft when saving all items", async () => {
    const scanFn = vi.fn().mockResolvedValue(sampleScan);
    const createFn = vi.fn().mockResolvedValue(sampleRecord);

    const { result } = renderHook(() =>
      useUploadQueue({
        scanFn,
        createFn,
        buildPayload: (scan) => ({
          amount: scan.amount,
          date: scan.date,
          category: scan.category,
          channel: scan.channel,
          product_name: scan.product_name,
        }),
        scanErrorText: "สแกนไม่สำเร็จ",
        saveErrorText: "บันทึกไม่สำเร็จ",
      }),
    );

    act(() => {
      result.current.addFiles([new File(["img"], "slip.png", { type: "image/png" })]);
    });

    await waitFor(() => {
      expect(result.current.items[0]?.status).toBe("review");
    });

    const editedDraft: CreateExpensePayload = {
      amount: 999,
      date: "2026-05-02",
      category: "ค่าขนส่ง",
      channel: "LINE",
      product_name: "Edited",
    };

    act(() => {
      result.current.updateDraft(result.current.items[0].id, editedDraft);
    });

    await act(async () => {
      await result.current.saveAll();
    });

    expect(createFn).toHaveBeenCalledWith(editedDraft);
    expect(result.current.items[0].status).toBe("saved");
    expect(result.current.savedCount).toBe(1);
  });
});
