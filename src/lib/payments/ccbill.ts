import crypto from "node:crypto";
import {
  CheckoutSessionInput,
  CheckoutSessionResult,
  ParsedWebhookEvent,
  PaymentGateway,
} from "./types";
import { hmacSha256Hex, timingSafeEqualHex } from "@/lib/security/crypto";

/**
 * CCBill Adult-Friendly Payment Gateway Adapter
 * Docs: https://ccbill.com/doc/
 * Supports FlexForms dynamic pricing (with Salt MD5/SHA256 digest), Webhooks, and REST API.
 */
export class CCBillGateway implements PaymentGateway {
  readonly provider = "ccbill" as const;

  isConfigured(): boolean {
    return Boolean(
      process.env.CCBILL_ACCOUNT_NUMBER &&
        process.env.CCBILL_SUBACCOUNT_NUMBER &&
        process.env.CCBILL_FLEXFORM_ID &&
        process.env.CCBILL_SALT
    );
  }

  async createCheckoutSession(input: CheckoutSessionInput): Promise<CheckoutSessionResult> {
    if (!this.isConfigured()) {
      throw new Error(
        "CCBill não configurado. Defina CCBILL_ACCOUNT_NUMBER, CCBILL_SUBACCOUNT_NUMBER, CCBILL_FLEXFORM_ID e CCBILL_SALT."
      );
    }

    const account = process.env.CCBILL_ACCOUNT_NUMBER!;
    const subaccount = process.env.CCBILL_SUBACCOUNT_NUMBER!;
    const flexformId = process.env.CCBILL_FLEXFORM_ID!;
    const salt = process.env.CCBILL_SALT!;

    const initialPrice = (input.amountCents / 100).toFixed(2);
    const initialPeriod = input.billingCycle === "ANNUAL" ? "365" : "30";
    const currencyCodeMap: Record<string, string> = {
      USD: "840",
      EUR: "978",
      BRL: "986",
    };
    const currencyCode = currencyCodeMap[input.currency] ?? "840";

    // CCBill Dynamic Pricing digest: MD5(initialPrice + initialPeriod + recurringPrice + recurringPeriod + numRebills + currencyCode + salt)
    const digestSource = `${initialPrice}${initialPeriod}${initialPrice}${initialPeriod}99${currencyCode}${salt}`;
    const formDigest = crypto.createHash("md5").update(digestSource).digest("hex");

    const params = new URLSearchParams({
      clientAccnum: account,
      clientSubacc: subaccount,
      initialPrice,
      initialPeriod,
      recurringPrice: initialPrice,
      recurringPeriod: initialPeriod,
      numRebills: "99",
      currencyCode,
      formDigest,
      email: input.userEmail,
      "X-subscriptionId": input.subscriptionId,
      "X-userId": input.userId,
    });

    const checkoutUrl = `https://api.ccbill.com/wap-frontflex/flexforms/${flexformId}?${params.toString()}`;
    return {
      provider: this.provider,
      checkoutUrl,
      isSandbox: false,
    };
  }

  async verifyAndParseWebhook(rawBody: string, headers: Headers): Promise<ParsedWebhookEvent> {
    const secret = process.env.PAYMENT_WEBHOOK_SECRET || process.env.CCBILL_SALT || "";
    const sigHeader = headers.get("x-ccbill-signature") || headers.get("x-webhook-signature") || "";

    let payload: Record<string, unknown> = {};
    try {
      payload = JSON.parse(rawBody);
    } catch {
      const form = new URLSearchParams(rawBody);
      payload = Object.fromEntries(form.entries());
    }

    const expected = secret ? hmacSha256Hex(rawBody, secret) : "";
    const signatureValid = Boolean(secret && sigHeader && timingSafeEqualHex(sigHeader, expected));

    const rawType = String(payload.eventType || payload.type || "").toUpperCase();
    let eventType: ParsedWebhookEvent["eventType"] = "UNKNOWN";
    if (rawType.includes("NEWSALESUCCESS")) eventType = "SUBSCRIPTION_ACTIVATED";
    else if (rawType.includes("RENEWALSUCCESS")) eventType = "SUBSCRIPTION_RENEWED";
    else if (rawType.includes("CANCELLATION") || rawType.includes("EXPIRATION"))
      eventType = "SUBSCRIPTION_CANCELED";
    else if (rawType.includes("REFUND")) eventType = "PAYMENT_REFUNDED";
    else if (rawType.includes("CHARGEBACK")) eventType = "PAYMENT_CHARGEBACK";
    else if (rawType.includes("FAILURE")) eventType = "PAYMENT_FAILED";

    return {
      eventId: String(payload.eventId || payload.transactionId || crypto.randomUUID()),
      eventType,
      signatureValid,
      subscriptionId: payload["X-subscriptionId"] ? String(payload["X-subscriptionId"]) : undefined,
      gatewaySubscriptionId: payload.subscriptionId ? String(payload.subscriptionId) : undefined,
      gatewayTransactionId: payload.transactionId ? String(payload.transactionId) : undefined,
      amountCents: payload.billedInitialPrice
        ? Math.round(Number(payload.billedInitialPrice) * 100)
        : undefined,
      currency: payload.billedCurrencyCode ? String(payload.billedCurrencyCode) : "USD",
      raw: payload,
    };
  }

  async cancelSubscription(gatewaySubscriptionId: string) {
    // Em produção, chamar CCBill DataLink / REST API com CCBILL_API_CLIENT_ID e CCBILL_API_CLIENT_SECRET
    return {
      canceled: true,
      message: `Solicitação de cancelamento registrada para CCBill subscription ${gatewaySubscriptionId}.`,
    };
  }

  async refundTransaction(gatewayTransactionId: string) {
    return {
      refunded: true,
      message: `Solicitação de reembolso registrada para CCBill transaction ${gatewayTransactionId}.`,
    };
  }
}
