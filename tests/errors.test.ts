import { describe, expect, it } from "vitest";
import { errorMessage } from "@/lib/errors";

describe("lib/errors", () => {
  it("prefers nested API error.message, then response.data.message, then Error.message", () => {
    expect(
      errorMessage(
        {
          response: { data: { error: { message: "สลิปซ้ำ" }, message: "Bad Request" } },
          message: "Request failed",
        },
        "fallback",
      ),
    ).toBe("สลิปซ้ำ");

    expect(
      errorMessage(
        {
          response: { data: { message: "Unauthorized" } },
          message: "Request failed",
        },
        "fallback",
      ),
    ).toBe("Unauthorized");

    expect(errorMessage(new Error("Network Error"), "fallback")).toBe("Network Error");
  });

  it("returns fallback when no message is available", () => {
    expect(errorMessage(null, "เกิดข้อผิดพลาด")).toBe("เกิดข้อผิดพลาด");
    expect(errorMessage({}, "เกิดข้อผิดพลาด")).toBe("เกิดข้อผิดพลาด");
  });
});
