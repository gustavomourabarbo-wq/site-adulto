import { describe, expect, it } from "vitest";
import {
  S6XPAY_FALLBACK_URLS,
  formatBrlPrice,
  resolvePlanPriceCents,
  resolveSafeNextPath,
} from "../src/lib/payments/client-checkout";

describe("Client Checkout Helpers", () => {
  it("resolves official BRL prices for monthly and annual cycles", () => {
    expect(resolvePlanPriceCents("trial7", "MONTHLY")).toBe(790);
    expect(resolvePlanPriceCents("basic", "MONTHLY")).toBe(1490);
    expect(resolvePlanPriceCents("premium", "MONTHLY")).toBe(2990);
    expect(resolvePlanPriceCents("vip", "MONTHLY")).toBe(4990);
    expect(resolvePlanPriceCents("basic", "ANNUAL")).toBe(11990);
    expect(resolvePlanPriceCents("premium", "ANNUAL")).toBe(29090);
    expect(resolvePlanPriceCents("vip", "ANNUAL")).toBe(49090);
  });

  it("formats BRL prices with comma separator", () => {
    expect(formatBrlPrice(2990)).toBe("R$ 29,90");
    expect(formatBrlPrice(49090)).toBe("R$ 490,90");
  });

  it("allows safe relative next paths and blocks external redirects", () => {
    expect(resolveSafeNextPath("/#planos")).toBe("/#planos");
    expect(resolveSafeNextPath("/catalog?tier=VIP")).toBe("/catalog?tier=VIP");
    expect(resolveSafeNextPath("https://evil.com")).toBe("/account");
    expect(resolveSafeNextPath("//evil.com")).toBe("/account");
    expect(resolveSafeNextPath(null)).toBe("/account");
  });

  it("defines S6XPay checkout URLs for all plan and cycle combinations", () => {
    expect(S6XPAY_FALLBACK_URLS.trial7_MONTHLY).toMatch(/^https:\/\/pay\.s6xpay\.com\//);
    for (const plan of ["basic", "premium", "vip"]) {
      for (const cycle of ["MONTHLY", "ANNUAL"]) {
        expect(S6XPAY_FALLBACK_URLS[`${plan}_${cycle}`]).toMatch(/^https:\/\/pay\.s6xpay\.com\//);
      }
    }
  });
});
