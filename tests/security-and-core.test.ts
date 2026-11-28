import { describe, expect, it } from "vitest";
import {
  decryptSensitiveText,
  encryptSensitiveText,
  hashPassword,
  hmacSha256Hex,
  verifyPassword,
} from "../src/lib/security/crypto";
import { checkRateLimit } from "../src/lib/security/rate-limit";
import { canAccessTier } from "../src/lib/auth/session";
import { LocalDevStorageProvider, verifyLocalStreamToken } from "../src/lib/storage/local";
import { SandboxGateway } from "../src/lib/payments/sandbox";

describe("Security & Core Access Control", () => {
  it("hashes and verifies passwords with scrypt", async () => {
    const hash = await hashPassword("SuperSecret!2026");
    expect(await verifyPassword("SuperSecret!2026", hash)).toBe(true);
    expect(await verifyPassword("WrongPassword", hash)).toBe(false);
  });

  it("encrypts and decrypts 2257 performer PII with AES-256-GCM", () => {
    const cipher = encryptSensitiveText("Maria Silva Santos");
    expect(cipher).not.toContain("Maria");
    expect(decryptSensitiveText(cipher)).toBe("Maria Silva Santos");
  });

  it("enforces sliding-window rate limits", () => {
    const key = `test-ip-${Date.now()}`;
    expect(checkRateLimit(key, 2, 10_000).allowed).toBe(true);
    expect(checkRateLimit(key, 2, 10_000).allowed).toBe(true);
    expect(checkRateLimit(key, 2, 10_000).allowed).toBe(false);
  });

  it("enforces subscription tier hierarchy", () => {
    expect(canAccessTier("VISITOR", "VISITOR")).toBe(true);
    expect(canAccessTier("VISITOR", "FREE")).toBe(false);
    expect(canAccessTier("FREE", "FREE")).toBe(true);
    expect(canAccessTier("FREE", "BASIC")).toBe(false);
    expect(canAccessTier("BASIC", "BASIC")).toBe(true);
    expect(canAccessTier("BASIC", "PREMIUM")).toBe(false);
    expect(canAccessTier("PREMIUM", "BASIC")).toBe(true);
    expect(canAccessTier("VIP", "VIP")).toBe(true);
    expect(canAccessTier("ADMIN", "VIP")).toBe(true);
  });

  it("generates and validates time-limited signed stream URLs", () => {
    const storage = new LocalDevStorageProvider();
    const signed = storage.getSignedStreamUrl("demo-video-1", 300);
    const url = new URL(`http://localhost:3000${signed.playbackUrl}`);
    const expires = url.searchParams.get("expires");
    const token = url.searchParams.get("token");

    expect(verifyLocalStreamToken("demo-video-1", expires, token)).toBe(true);
    expect(verifyLocalStreamToken("demo-video-2", expires, token)).toBe(false);
    expect(verifyLocalStreamToken("demo-video-1", "1000", token)).toBe(false);
  });

  it("rejects tampered payment webhook signatures", async () => {
    const gw = new SandboxGateway();
    const payload = JSON.stringify({
      eventId: "evt_1",
      eventType: "SUBSCRIPTION_ACTIVATED",
      subscriptionId: "sub_1",
    });
    const secret =
      process.env.PAYMENT_WEBHOOK_SECRET || "dev-webhook-secret-change-in-production";
    const validSig = hmacSha256Hex(payload, secret);

    const validHeaders = new Headers({ "x-noirve-signature": validSig });
    const invalidHeaders = new Headers({ "x-noirve-signature": "0000" });

    const okResult = await gw.verifyAndParseWebhook(payload, validHeaders);
    const badResult = await gw.verifyAndParseWebhook(payload, invalidHeaders);

    expect(okResult.signatureValid).toBe(true);
    expect(badResult.signatureValid).toBe(false);
  });
});
