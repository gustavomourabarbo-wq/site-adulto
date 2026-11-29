export type GatewayProviderName = "s6xpay" | "ccbill" | "segpay" | "verotel" | "sandbox";

export interface CheckoutSessionInput {
  userId: string;
  userEmail: string;
  planId: string;
  planSlug: string;
  planName: string;
  billingCycle: "MONTHLY" | "ANNUAL";
  amountCents: number;
  currency: "USD" | "EUR" | "BRL";
  trialDays: number;
  couponCode?: string;
  successUrl: string;
  cancelUrl: string;
  subscriptionId: string;
}

export interface CheckoutSessionResult {
  provider: GatewayProviderName;
  checkoutUrl: string;
  isSandbox: boolean;
  notice?: string;
}

export interface ParsedWebhookEvent {
  eventId: string;
  eventType:
    | "SUBSCRIPTION_ACTIVATED"
    | "SUBSCRIPTION_RENEWED"
    | "SUBSCRIPTION_CANCELED"
    | "PAYMENT_REFUNDED"
    | "PAYMENT_CHARGEBACK"
    | "PAYMENT_FAILED"
    | "UNKNOWN";
  signatureValid: boolean;
  subscriptionId?: string;
  gatewaySubscriptionId?: string;
  gatewayTransactionId?: string;
  amountCents?: number;
  currency?: string;
  raw: Record<string, unknown>;
}

export interface PaymentGateway {
  readonly provider: GatewayProviderName;
  isConfigured(): boolean;
  createCheckoutSession(input: CheckoutSessionInput): Promise<CheckoutSessionResult>;
  verifyAndParseWebhook(rawBody: string, headers: Headers): Promise<ParsedWebhookEvent>;
  cancelSubscription(gatewaySubscriptionId: string): Promise<{ canceled: boolean; message: string }>;
  refundTransaction(gatewayTransactionId: string, amountCents?: number): Promise<{ refunded: boolean; message: string }>;
}
