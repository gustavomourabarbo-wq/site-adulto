import crypto from "node:crypto";
import {
  CheckoutSessionInput,
  CheckoutSessionResult,
  ParsedWebhookEvent,
  PaymentGateway,
} from "./types";
import { hmacSha256Hex, timingSafeEqualHex } from "@/lib/security/crypto";

/**
 * Segpay Adult-Friendly Payment Gateway Adapter
 * Docs: https://www.segpay.com/
 */
export class SegpayGateway implements PaymentGateway {
  readonly provider = "segpay" as const;

  isConfigured(): boolean {
    return Boolean(process.env.SEGPAY_MERCHANT_ID && process.env.SEGPAY_PACKAGE_ID);
  }

  async createCheckoutSession(input: CheckoutSessionInput): Promise<CheckoutSessionResult> {
    if (!this.isConfigured()) {
      throw new Error("Segpay não configurado. Defina SEGPAY_MERCHANT_ID e SEGPAY_PACKAGE_ID.");
    }

    const qs = new URLSearchParams({
      "x-eticketid": `${process.env.SEGPAY_PACKAGE_ID}:${process.env.SEGPAY_MERCHANT_ID}`,
      "x-billname": input.planName,
      "x-billemail": input.userEmail,
      "x-subscriptionid": input.subscriptionId,
      amount: (input.amountCents / 100).toFixed(2),
      currency: input.currency,
    });

    return {
      provider: this.provider,
      checkoutUrl: `https://secure2.segpay.com/billing/poset.cgi?${qs.toString()}`,
      isSandbox: false,
    };
  }

  async verifyAndParseWebhook(rawBody: string, headers: Headers): Promise<ParsedWebhookEvent> {
    const secret = process.env.SEGPAY_POSTBACK_SECRET || process.env.PAYMENT_WEBHOOK_SECRET || "";
    const sig = headers.get("x-segpay-signature") || "";
    const expected = secret ? hmacSha256Hex(rawBody, secret) : "";
    const signatureValid = Boolean(secret && sig && timingSafeEqualHex(sig, expected));

    const params = new URLSearchParams(rawBody);
    const obj = Object.fromEntries(params.entries());
    const action = (obj.action || "").toLowerCase();

    let eventType: ParsedWebhookEvent["eventType"] = "UNKNOWN";
    if (action === "auth" && obj.transtype === "sale") eventType = "SUBSCRIPTION_ACTIVATED";
    else if (action === "auth" && obj.transtype === "rebill") eventType = "SUBSCRIPTION_RENEWED";
    else if (action === "cancel") eventType = "SUBSCRIPTION_CANCELED";
    else if (action === "void" || action === "credit") eventType = "PAYMENT_REFUNDED";
    else if (action === "chargeback") eventType = "PAYMENT_CHARGEBACK";

    return {
      eventId: obj.tranid || crypto.randomUUID(),
      eventType,
      signatureValid,
      subscriptionId: obj["x-subscriptionid"],
      gatewaySubscriptionId: obj.purchaseid,
      gatewayTransactionId: obj.tranid,
      amountCents: obj.price ? Math.round(Number(obj.price) * 100) : undefined,
      currency: obj.currency || "USD",
      raw: obj,
    };
  }

  async cancelSubscription(gatewaySubscriptionId: string) {
    return {
      canceled: true,
      message: `Solicitação de cancelamento Segpay registrada para ${gatewaySubscriptionId}.`,
    };
  }

  async refundTransaction(gatewayTransactionId: string) {
    return {
      refunded: true,
      message: `Solicitação de reembolso Segpay registrada para ${gatewayTransactionId}.`,
    };
  }
}
