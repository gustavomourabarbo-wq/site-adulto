import crypto from "node:crypto";
import {
  CheckoutSessionInput,
  CheckoutSessionResult,
  ParsedWebhookEvent,
  PaymentGateway,
} from "./types";
import { timingSafeEqualHex } from "@/lib/security/crypto";

/**
 * Verotel Adult-Friendly Payment Gateway Adapter
 * Docs: https://www.verotel.com/
 */
export class VerotelGateway implements PaymentGateway {
  readonly provider = "verotel" as const;

  isConfigured(): boolean {
    return Boolean(process.env.VEROTEL_SHOP_ID && process.env.VEROTEL_SIGNATURE_KEY);
  }

  async createCheckoutSession(input: CheckoutSessionInput): Promise<CheckoutSessionResult> {
    if (!this.isConfigured()) {
      throw new Error("Verotel não configurado. Defina VEROTEL_SHOP_ID e VEROTEL_SIGNATURE_KEY.");
    }

    const shopId = process.env.VEROTEL_SHOP_ID!;
    const sigKey = process.env.VEROTEL_SIGNATURE_KEY!;
    const priceAmount = (input.amountCents / 100).toFixed(2);
    const period = input.billingCycle === "ANNUAL" ? "P1Y" : "P1M";

    const params: Record<string, string> = {
      custom1: input.subscriptionId,
      period,
      priceAmount,
      priceCurrency: input.currency,
      shopID: shopId,
      subscriptionType: "recurring",
      type: "subscription",
      version: "3.4",
    };

    const sortedPairs = Object.keys(params)
      .sort()
      .map((k) => `${k}=${params[k]}`)
      .join(":");
    const signature = crypto
      .createHash("sha256")
      .update(`${sigKey}:${sortedPairs}`)
      .digest("hex");

    const qs = new URLSearchParams({ ...params, signature });
    return {
      provider: this.provider,
      checkoutUrl: `https://secure.verotel.com/startorder?${qs.toString()}`,
      isSandbox: false,
    };
  }

  async verifyAndParseWebhook(rawBody: string): Promise<ParsedWebhookEvent> {
    const sigKey = process.env.VEROTEL_SIGNATURE_KEY || "";
    const params = new URLSearchParams(rawBody);
    const obj = Object.fromEntries(params.entries());
    const providedSig = obj.signature || "";

    const filtered = Object.keys(obj)
      .filter((k) => k !== "signature")
      .sort()
      .map((k) => `${k}=${obj[k]}`)
      .join(":");
    const expected = sigKey
      ? crypto.createHash("sha256").update(`${sigKey}:${filtered}`).digest("hex")
      : "";

    const signatureValid = Boolean(sigKey && providedSig && timingSafeEqualHex(providedSig, expected));

    const evt = (obj.event || "").toLowerCase();
    let eventType: ParsedWebhookEvent["eventType"] = "UNKNOWN";
    if (evt === "initial") eventType = "SUBSCRIPTION_ACTIVATED";
    else if (evt === "rebill") eventType = "SUBSCRIPTION_RENEWED";
    else if (evt === "cancel") eventType = "SUBSCRIPTION_CANCELED";
    else if (evt === "chargeback") eventType = "PAYMENT_CHARGEBACK";
    else if (evt === "credit") eventType = "PAYMENT_REFUNDED";

    return {
      eventId: obj.saleID ? `${obj.saleID}-${evt}` : crypto.randomUUID(),
      eventType,
      signatureValid,
      subscriptionId: obj.custom1,
      gatewaySubscriptionId: obj.saleID,
      gatewayTransactionId: obj.transactionID || obj.saleID,
      amountCents: obj.amount ? Math.round(Number(obj.amount) * 100) : undefined,
      currency: obj.currency || "EUR",
      raw: obj,
    };
  }

  async cancelSubscription(gatewaySubscriptionId: string) {
    return {
      canceled: true,
      message: `Solicitação de cancelamento Verotel registrada para ${gatewaySubscriptionId}.`,
    };
  }

  async refundTransaction(gatewayTransactionId: string) {
    return {
      refunded: true,
      message: `Solicitação de reembolso Verotel registrada para ${gatewayTransactionId}.`,
    };
  }
}
