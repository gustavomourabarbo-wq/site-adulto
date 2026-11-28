import crypto from "node:crypto";
import {
  CheckoutSessionInput,
  CheckoutSessionResult,
  ParsedWebhookEvent,
  PaymentGateway,
} from "./types";
import { hmacSha256Hex, timingSafeEqualHex } from "@/lib/security/crypto";

/**
 * Sandbox Gateway — EXCLUSIVO PARA DESENVOLVIMENTO LOCAL.
 * Nunca simula cobrança real e exige assinatura HMAC no webhook para liberar acesso.
 */
export class SandboxGateway implements PaymentGateway {
  readonly provider = "sandbox" as const;

  isConfigured(): boolean {
    return process.env.NODE_ENV !== "production";
  }

  async createCheckoutSession(input: CheckoutSessionInput): Promise<CheckoutSessionResult> {
    if (process.env.NODE_ENV === "production") {
      throw new Error("SandboxGateway é proibido em produção. Configure CCBill, Segpay ou Verotel.");
    }

    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
    const qs = new URLSearchParams({
      subscriptionId: input.subscriptionId,
      plan: input.planSlug,
      cycle: input.billingCycle,
      amountCents: String(input.amountCents),
      currency: input.currency,
    });

    return {
      provider: this.provider,
      checkoutUrl: `${baseUrl}/checkout/sandbox?${qs.toString()}`,
      isSandbox: true,
      notice:
        "Modo Sandbox de desenvolvimento: o acesso só é liberado após o disparo e validação do webhook HMAC assinado.",
    };
  }

  async verifyAndParseWebhook(rawBody: string, headers: Headers): Promise<ParsedWebhookEvent> {
    const secret = process.env.PAYMENT_WEBHOOK_SECRET || "dev-webhook-secret-change-in-production";
    const sig = headers.get("x-noirve-signature") || "";
    const expected = hmacSha256Hex(rawBody, secret);
    const signatureValid = Boolean(sig && timingSafeEqualHex(sig, expected));

    const payload = JSON.parse(rawBody) as Record<string, unknown>;
    return {
      eventId: String(payload.eventId || crypto.randomUUID()),
      eventType: (payload.eventType as ParsedWebhookEvent["eventType"]) || "UNKNOWN",
      signatureValid,
      subscriptionId: payload.subscriptionId ? String(payload.subscriptionId) : undefined,
      gatewaySubscriptionId: payload.gatewaySubscriptionId
        ? String(payload.gatewaySubscriptionId)
        : undefined,
      gatewayTransactionId: payload.gatewayTransactionId
        ? String(payload.gatewayTransactionId)
        : undefined,
      amountCents: typeof payload.amountCents === "number" ? payload.amountCents : undefined,
      currency: payload.currency ? String(payload.currency) : "USD",
      raw: payload,
    };
  }

  async cancelSubscription(gatewaySubscriptionId: string) {
    return {
      canceled: true,
      message: `Assinatura sandbox ${gatewaySubscriptionId} marcada para cancelamento.`,
    };
  }

  async refundTransaction(gatewayTransactionId: string) {
    return {
      refunded: true,
      message: `Transação sandbox ${gatewayTransactionId} marcada como reembolsada.`,
    };
  }
}
