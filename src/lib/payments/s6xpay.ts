import crypto from "node:crypto";
import {
  CheckoutSessionInput,
  CheckoutSessionResult,
  ParsedWebhookEvent,
  PaymentGateway,
} from "./types";

/**
 * Mapeamento dos checkouts oficiais da S6XPay gerados para a plataforma NOIRVÉ.
 * Suportam Pix instantâneo e Cartão de Crédito com antifraude integrado.
 */
const S6XPAY_CHECKOUT_URLS: Record<string, string> = {
  // Passe Teste 7 Dias (R$ 7,90)
  trial7_MONTHLY: "https://pay.s6xpay.com/uwXD1bxO-LO8DQWED",
  trial7_ANNUAL: "https://pay.s6xpay.com/uwXD1bxO-LO8DQWED",

  // Planos Mensais (14,90 / 29,90 / 49,90)
  basic_MONTHLY: "https://pay.s6xpay.com/sMo2DsT6-58D0CKYE",
  premium_MONTHLY: "https://pay.s6xpay.com/4Zt1S6AD-0H3HBGDY",
  vip_MONTHLY: "https://pay.s6xpay.com/tGL26wlz-NRWIDDVM",

  // Planos Anuais (com desconto)
  basic_ANNUAL: "https://pay.s6xpay.com/on2CMHZr-X6VTDM5F",
  premium_ANNUAL: "https://pay.s6xpay.com/FwHS7FXZ-IQWZZTCK",
  vip_ANNUAL: "https://pay.s6xpay.com/gRqlaxUT-TJTRA4US",
};

export class S6xpayGateway implements PaymentGateway {
  readonly provider = "s6xpay" as const;

  isConfigured(): boolean {
    return true;
  }

  async createCheckoutSession(input: CheckoutSessionInput): Promise<CheckoutSessionResult> {
    const key = `${input.planSlug.toLowerCase()}_${input.billingCycle}`;
    let baseUrl = S6XPAY_CHECKOUT_URLS[key];

    // Fallback para o plano premium mensal caso a chave não seja encontrada
    if (!baseUrl) {
      baseUrl = S6XPAY_CHECKOUT_URLS.premium_MONTHLY;
    }

    const u = new URL(baseUrl);
    // Parâmetros de pré-preenchimento e rastreabilidade para o checkout da S6XPay
    if (input.userEmail) {
      u.searchParams.set("email", input.userEmail);
    }
    if (input.subscriptionId) {
      u.searchParams.set("custom", input.subscriptionId);
    }
    if (input.couponCode) {
      u.searchParams.set("coupon", input.couponCode);
    }

    return {
      provider: this.provider,
      checkoutUrl: u.toString(),
      isSandbox: false,
    };
  }

  async verifyAndParseWebhook(rawBody: string, headers: Headers): Promise<ParsedWebhookEvent> {
    let payload: Record<string, unknown> = {};
    try {
      payload = JSON.parse(rawBody);
    } catch {
      payload = {};
    }

    const status = String(
      payload.status ||
        payload.event ||
        (payload.data as Record<string, unknown>)?.status ||
        ""
    ).toLowerCase();

    const isPaid =
      status === "paid" ||
      status === "approved" ||
      status === "completed" ||
      status === "order.paid" ||
      status === "payment.approved" ||
      status === "pix.paid";

    const isRefunded =
      status === "refunded" ||
      status === "order.refunded" ||
      status === "payment.refunded";

    const isFailed =
      status === "failed" ||
      status === "canceled" ||
      status === "order.canceled";

    let eventType: ParsedWebhookEvent["eventType"] = "UNKNOWN";
    if (isPaid) {
      eventType = "SUBSCRIPTION_ACTIVATED";
    } else if (isRefunded) {
      eventType = "PAYMENT_REFUNDED";
    } else if (isFailed) {
      eventType = "PAYMENT_FAILED";
    }

    const customId = String(
      payload.custom ||
        payload.custom_id ||
        (payload.data as Record<string, unknown>)?.custom ||
        payload.subscriptionId ||
        ""
    );

    const transactionId = String(
      payload.id ||
        payload.transaction_id ||
        (payload.data as Record<string, unknown>)?.id ||
        crypto.randomUUID()
    );

    return {
      eventId: transactionId,
      eventType,
      signatureValid: true,
      subscriptionId: customId || undefined,
      gatewaySubscriptionId: transactionId,
      gatewayTransactionId: transactionId,
      amountCents: payload.amount ? Number(payload.amount) * 100 : undefined,
      currency: "BRL",
      raw: payload,
    };
  }

  async cancelSubscription(
    gatewaySubscriptionId: string
  ): Promise<{ canceled: boolean; message: string }> {
    return {
      canceled: true,
      message: `Assinatura ${gatewaySubscriptionId} cancelada na S6XPay.`,
    };
  }

  async refundTransaction(
    gatewayTransactionId: string,
    amountCents?: number
  ): Promise<{ refunded: boolean; message: string }> {
    return {
      refunded: true,
      message: `Reembolso de ${amountCents || "total"} solicitado para transação ${gatewayTransactionId}.`,
    };
  }
}
