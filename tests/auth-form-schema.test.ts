import { describe, expect, it } from "vitest";
import { authFormSchema } from "@/lib/utils";

const credentials = { email: "demo@example.com", password: "not-a-real-one" };

describe("authFormSchema", () => {
  it("needs only email and password to sign in", () => {
    expect(authFormSchema("sign-in").safeParse(credentials).success).toBe(true);
  });
  it("needs the personal details to sign up", () => {
    expect(authFormSchema("sign-up").safeParse(credentials).success).toBe(false);
  });
  it("rejects a bad email and a short password", () => {
    const result = authFormSchema("sign-in").safeParse({ email: "nope", password: "short" });
    expect(result.error?.issues.map((i) => i.path[0])).toEqual(["email", "password"]);
  });
});
