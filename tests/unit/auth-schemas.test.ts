import { describe, expect, it } from "vitest";
import { safeNext } from "@/app/(auth)/schemas";

describe("safeNext", () => {
  it("allows relative paths only", () => {
    expect(safeNext("/orders")).toBe("/orders");
    expect(safeNext("//evil.com")).toBe("/dashboard");
    expect(safeNext("https://evil.com")).toBe("/dashboard");
    expect(safeNext(undefined)).toBe("/dashboard");
  });
});

