import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { UploadQueueList } from "@/components/UploadQueueList";
import type { UploadItem } from "@/lib/types";

function makeItem(overrides: Partial<UploadItem> = {}): UploadItem {
  return {
    id: "u1",
    file: new File(["img"], "receipt.png", { type: "image/png" }),
    previewUrl: "blob:preview",
    isPdf: false,
    status: "review",
    scan: {
      amount: 350,
      date: "2026-05-01",
      vendor: "Shop",
      invoice_ref: "",
      product_name: "Paper",
      category: "ค่าใช้จ่ายในการบริหาร",
      channel: "ทั่วไป",
      description: "",
      slip_url: "",
    },
    ...overrides,
  };
}

describe("components/UploadQueueList", () => {
  it("renders nothing when queue is empty", () => {
    const { container } = render(
      <UploadQueueList
        items={[]}
        onOpen={vi.fn()}
        onRetry={vi.fn()}
        onRemove={vi.fn()}
        onSaveAll={vi.fn()}
        onClear={vi.fn()}
        isSavingAll={false}
        reviewCount={0}
      />,
    );
    expect(container.firstChild).toBeNull();
  });

  it("renders review item and triggers open, remove, and saveAll", () => {
    const onOpen = vi.fn();
    const onRemove = vi.fn();
    const onSaveAll = vi.fn();
    const onClear = vi.fn();

    render(
      <UploadQueueList
        items={[makeItem()]}
        onOpen={onOpen}
        onRetry={vi.fn()}
        onRemove={onRemove}
        onSaveAll={onSaveAll}
        onClear={onClear}
        isSavingAll={false}
        reviewCount={1}
      />,
    );

    expect(screen.getByText("ไฟล์ที่อัปโหลด (1)")).toBeInTheDocument();
    expect(screen.getByText("receipt.png")).toBeInTheDocument();
    expect(screen.getByText("รอตรวจทาน")).toBeInTheDocument();

    fireEvent.click(screen.getByText("receipt.png"));
    expect(onOpen).toHaveBeenCalledWith("u1");

    fireEvent.click(screen.getByTitle("เอาไฟล์ออก"));
    expect(onRemove).toHaveBeenCalledWith("u1");

    fireEvent.click(screen.getByText("บันทึกทั้งหมด (1)"));
    expect(onSaveAll).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByText("ล้างรายการ"));
    expect(onClear).toHaveBeenCalledTimes(1);
  });

  it("renders error item with retry button", () => {
    const onRetry = vi.fn();

    render(
      <UploadQueueList
        items={[makeItem({ status: "error", scan: undefined, error: "ไฟล์เสีย" })]}
        onOpen={vi.fn()}
        onRetry={onRetry}
        onRemove={vi.fn()}
        onSaveAll={vi.fn()}
        onClear={vi.fn()}
        isSavingAll={false}
        reviewCount={0}
      />,
    );

    expect(screen.getByText("สแกนไม่สำเร็จ")).toBeInTheDocument();
    expect(screen.getByText("ไฟล์เสีย")).toBeInTheDocument();

    fireEvent.click(screen.getByTitle("ลองใหม่"));
    expect(onRetry).toHaveBeenCalledWith("u1");
  });
});
