import { describe, expect, it } from "vitest";
import {
  isPdfFile,
  isPdfUrl,
  MAX_UPLOAD_BYTES,
  partitionFiles,
  rejectReason,
} from "@/lib/files";

function makeFile(name: string, type: string, size = 1024): File {
  const file = new File(["x"], name, { type });
  Object.defineProperty(file, "size", { value: size });
  return file;
}

describe("lib/files", () => {
  it("detects PDF files by mime type or extension", () => {
    expect(isPdfFile(makeFile("doc.pdf", "application/pdf"))).toBe(true);
    expect(isPdfFile(makeFile("DOC.PDF", ""))).toBe(true);
    expect(isPdfFile(makeFile("slip.png", "image/png"))).toBe(false);
  });

  it("detects PDF URLs ignoring query and hash", () => {
    expect(isPdfUrl("https://example.com/files/a.pdf?token=123#page=1")).toBe(true);
    expect(isPdfUrl("https://example.com/files/a.png?format=pdf")).toBe(false);
    expect(isPdfUrl(undefined)).toBe(false);
  });

  it("validates file type, empty files, and max size", () => {
    expect(rejectReason(makeFile("slip.jpg", "image/jpeg", 500))).toBeNull();
    expect(rejectReason(makeFile("slip.webp", "", 500))).toBeNull();
    expect(rejectReason(makeFile("doc.txt", "text/plain", 500))).toBe(
      "รองรับเฉพาะ JPG, PNG, WebP หรือ PDF",
    );
    expect(rejectReason(makeFile("empty.png", "image/png", 0))).toBe("ไฟล์ว่างเปล่า");
    expect(rejectReason(makeFile("huge.png", "image/png", MAX_UPLOAD_BYTES + 1))).toBe(
      "ไฟล์ใหญ่เกิน 10 MB",
    );
  });

  it("partitions accepted and rejected files with reasons", () => {
    const valid = makeFile("ok.png", "image/png", 100);
    const badType = makeFile("note.docx", "application/msword", 100);
    const empty = makeFile("zero.pdf", "application/pdf", 0);

    const result = partitionFiles([valid, badType, empty]);
    expect(result.accepted).toEqual([valid]);
    expect(result.rejected).toEqual([
      "note.docx: รองรับเฉพาะ JPG, PNG, WebP หรือ PDF",
      "zero.pdf: ไฟล์ว่างเปล่า",
    ]);
  });
});
