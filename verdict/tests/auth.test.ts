import { describe, expect, it } from "vitest";
import { isGoogleOAuthConfigured, signSessionToken, verifySessionToken } from "@/lib/auth";

describe("auth session tokens", () => {
  it("signs and verifies a valid session token", () => {
    const token = signSessionToken({
      sub: "12345",
      email: "reviewer@verdict.dev",
      name: "Reviewer",
    });
    const decoded = verifySessionToken(token);
    expect(decoded).not.toBeNull();
    expect(decoded?.email).toBe("reviewer@verdict.dev");
    expect(decoded?.sub).toBe("12345");
  });

  it("rejects tampered tokens", () => {
    const token = signSessionToken({
      sub: "12345",
      email: "reviewer@verdict.dev",
      name: "Reviewer",
    });
    const [payload, sig] = token.split(".");
    const tampered = `${payload}.${sig.slice(0, -1)}${sig.endsWith("a") ? "b" : "a"}`;
    expect(verifySessionToken(tampered)).toBeNull();
  });

  it("rejects expired tokens", () => {
    const token = signSessionToken(
      {
        sub: "12345",
        email: "reviewer@verdict.dev",
        name: "Reviewer",
      },
      -10
    );
    expect(verifySessionToken(token)).toBeNull();
  });

  it("reports OAuth configuration accurately from environment variables", () => {
    const prevId = process.env.GOOGLE_CLIENT_ID;
    const prevSecret = process.env.GOOGLE_CLIENT_SECRET;
    delete process.env.GOOGLE_CLIENT_ID;
    delete process.env.GOOGLE_CLIENT_SECRET;
    expect(isGoogleOAuthConfigured()).toBe(false);
    process.env.GOOGLE_CLIENT_ID = "client-id";
    process.env.GOOGLE_CLIENT_SECRET = "client-secret";
    expect(isGoogleOAuthConfigured()).toBe(true);
    if (prevId === undefined) delete process.env.GOOGLE_CLIENT_ID;
    else process.env.GOOGLE_CLIENT_ID = prevId;
    if (prevSecret === undefined) delete process.env.GOOGLE_CLIENT_SECRET;
    else process.env.GOOGLE_CLIENT_SECRET = prevSecret;
  });
});
