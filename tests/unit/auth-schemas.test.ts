import { describe, expect, it } from "vitest";
import { safeNext, signupSchema } from "@/app/(auth)/schemas";

describe("safeNext", () => {
  it("allows relative paths only", () => {
    expect(safeNext("/orders")).toBe("/orders");
    expect(safeNext("//evil.com")).toBe("/dashboard");
    expect(safeNext("https://evil.com")).toBe("/dashboard");
    expect(safeNext(undefined)).toBe("/dashboard");
  });
});

describe("signupSchema", () => {
  it("requires 8+ char passwords and a valid email", () => {
    expect(signupSchema.safeParse({ fullName: "Ana", email: "a@b.co", password: "1234567" }).success).toBe(false);
    expect(signupSchema.safeParse({ fullName: "Ana", email: "nope", password: "12345678" }).success).toBe(false);
    expect(signupSchema.safeParse({ fullName: "Ana", email: "A@B.co ", password: "12345678" }).success).toBe(true);
  });
});
