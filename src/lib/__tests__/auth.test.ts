import { describe, expect, it } from "vitest";
import {
  generateDeviceApiToken,
  hashPassword,
  sha256Hex,
  verifyPassword,
} from "../auth/password";
import { SlidingWindowRateLimiter } from "../auth/rate-limit";

describe("Authentication helpers", () => {
  it("hashes and verifies passwords with scrypt", async () => {
    const hash = await hashPassword("puutarha2026!");
    expect(hash.startsWith("scrypt$")).toBe(true);
    expect(await verifyPassword("puutarha2026!", hash)).toBe(true);
    expect(await verifyPassword("vaara-salasana", hash)).toBe(false);
  });

  it("generates prefixed device API tokens with matching sha256 hash", () => {
    const token = generateDeviceApiToken();
    expect(token.rawToken.startsWith("vrs_")).toBe(true);
    expect(token.tokenPrefix).toBe(token.rawToken.slice(0, 12));
    expect(token.tokenHash).toBe(sha256Hex(token.rawToken));
  });

  it("blocks requests after rate limit threshold is reached", () => {
    const limiter = new SlidingWindowRateLimiter(3, 60_000);
    const t0 = 1_000_000;
    expect(limiter.check("ip:a", t0).allowed).toBe(true);
    limiter.record("ip:a", t0);
    limiter.record("ip:a", t0 + 100);
    limiter.record("ip:a", t0 + 200);
    const blocked = limiter.check("ip:a", t0 + 300);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSec).toBeGreaterThan(0);

    // After window elapses, allowed again
    expect(limiter.check("ip:a", t0 + 61_000).allowed).toBe(true);
  });
});
