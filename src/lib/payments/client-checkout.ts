export type BillingCycle = "MONTHLY" | "ANNUAL";

export const PLAN_FIXED_PRICES_BRL: Record<
  string,
  { monthly: number; annual: number; label: string }
> = {
  trial7: { monthly: 790, annual: 790, label: "PASSE 7 DIAS" },
  basic: { monthly: 1490, annual: 11990, label: "BASIC" },
  premium: { monthly: 2990, annual: 29090, label: "PREMIUM" },
  vip: { monthly: 4990, annual: 49090, label: "VIP" },
};

export const S6XPAY_FALLBACK_URLS: Record<string, string> = {
  trial7_MONTHLY: "https://pay.s6xpay.com/uwXD1bxO-LO8DQWED",
  trial7_ANNUAL: "https://pay.s6xpay.com/uwXD1bxO-LO8DQWED",
  basic_MONTHLY: "https://pay.s6xpay.com/sMo2DsT6-58D0CKYE",
  premium_MONTHLY: "https://pay.s6xpay.com/4Zt1S6AD-0H3HBGDY",
  vip_MONTHLY: "https://pay.s6xpay.com/tGL26wlz-NRWIDDVM",
  basic_ANNUAL: "https://pay.s6xpay.com/on2CMHZr-X6VTDM5F",
  premium_ANNUAL: "https://pay.s6xpay.com/FwHS7FXZ-IQWZZTCK",
  vip_ANNUAL: "https://pay.s6xpay.com/gRqlaxUT-TJTRA4US",
};

/** Resolve the authoritative BRL price in cents for a plan slug and billing cycle. */
export function resolvePlanPriceCents(
  planSlug: string,
  cycle: BillingCycle,
  fallbackCents = 1490
): number {
  const config = PLAN_FIXED_PRICES_BRL[planSlug.toLowerCase()];
  if (!config) return fallbackCents;
  return cycle === "ANNUAL" ? config.annual : config.monthly;
}

/** Format integer cents into Brazilian Real display text (e.g. 2990 -> "R$ 29,90"). */
export function formatBrlPrice(cents: number): string {
  const value = (cents / 100).toFixed(2).replace(".", ",");
  return `R$ ${value}`;
}

export interface SelectedPlanFromQuery {
  slug: string;
  cycle: BillingCycle;
  label: string;
  priceText: string;
  queryString: string;
}

/** Parse ?plan=&cycle= query parameters into display-ready plan metadata. */
export function parseSelectedPlanFromQuery(search: string): SelectedPlanFromQuery | null {
  const params = new URLSearchParams(search);
  const rawPlan = params.get("plan")?.toLowerCase() || "";
  const rawCycle: BillingCycle = params.get("cycle") === "ANNUAL" ? "ANNUAL" : "MONTHLY";
  const planMeta = PLAN_FIXED_PRICES_BRL[rawPlan];
  if (!planMeta) return null;

  const cents = resolvePlanPriceCents(rawPlan, rawCycle);
  return {
    slug: rawPlan,
    cycle: rawCycle,
    label: planMeta.label,
    priceText: `${formatBrlPrice(cents)} / ${rawCycle === "ANNUAL" ? "ano" : "mês"}`,
    queryString: params.toString(),
  };
}

/** Validate a relative redirect path to prevent open-redirect vulnerabilities. */
export function resolveSafeNextPath(
  nextPath: string | null | undefined,
  fallback = "/account"
): string {
  if (!nextPath) return fallback;
  if (nextPath.startsWith("/") && !nextPath.startsWith("//")) {
    return nextPath;
  }
  return fallback;
}

function createClientTxId(): string {
  return typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
    ? crypto.randomUUID()
    : `chk_${Date.now()}`;
}

export interface CheckoutInitiationResult {
  ok: boolean;
  checkoutUrl?: string;
  transactionId?: string;
  amountCents?: number;
  description?: string;
  error?: string;
}

/**
 * Create a checkout session on /api/checkout and build TrafficJunky tracking
 * metadata, falling back to direct S6XPay checkout URLs if the API fails.
 */
export async function initiateCheckoutRequest(input: {
  planSlug: string;
  billingCycle: BillingCycle;
  couponCode?: string;
  email?: string;
  fallbackCents?: number;
  fallbackLabel?: string;
}): Promise<CheckoutInitiationResult> {
  const normalizedSlug = input.planSlug.toLowerCase();
  const planConfig = PLAN_FIXED_PRICES_BRL[normalizedSlug];
  const fallbackLabel = input.fallbackLabel || planConfig?.label || input.planSlug.toUpperCase();
  const fallbackCents = resolvePlanPriceCents(
    normalizedSlug,
    input.billingCycle,
    input.fallbackCents ?? 1490
  );
  const rawFallbackUrl =
    S6XPAY_FALLBACK_URLS[`${normalizedSlug}_${input.billingCycle}`] ||
    S6XPAY_FALLBACK_URLS.premium_MONTHLY;
  const fallbackUrlObj = new URL(rawFallbackUrl);
  if (input.email?.trim()) {
    fallbackUrlObj.searchParams.set("email", input.email.trim().toLowerCase());
  }
  const fallbackUrl = fallbackUrlObj.toString();
  const cycleLabel = input.billingCycle === "ANNUAL" ? "Anual" : "Mensal";

  try {
    const res = await fetch("/api/checkout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        planSlug: normalizedSlug,
        billingCycle: input.billingCycle,
        currency: "BRL",
        couponCode: input.couponCode?.trim() || undefined,
        email: input.email?.trim().toLowerCase() || undefined,
      }),
    });

    const data = await res.json().catch(() => ({}));
    if (res.ok && data.checkoutUrl) {
      const planLabel = String(data.planName || fallbackLabel);
      return {
        ok: true,
        checkoutUrl: String(data.checkoutUrl),
        transactionId: String(data.paymentId || data.subscriptionId || createClientTxId()),
        amountCents: typeof data.amountCents === "number" ? data.amountCents : fallbackCents,
        description: `NOIRVE ${planLabel} - ${cycleLabel}`,
      };
    }

    if (fallbackUrl) {
      return {
        ok: true,
        checkoutUrl: fallbackUrl,
        transactionId: createClientTxId(),
        amountCents: fallbackCents,
        description: `NOIRVE ${fallbackLabel} - ${cycleLabel}`,
      };
    }

    return { ok: false, error: data.error || "Erro ao iniciar checkout." };
  } catch {
    if (fallbackUrl) {
      return {
        ok: true,
        checkoutUrl: fallbackUrl,
        transactionId: createClientTxId(),
        amountCents: fallbackCents,
        description: `NOIRVE ${fallbackLabel} - ${cycleLabel}`,
      };
    }
    return { ok: false, error: "Falha de conexão ao iniciar assinatura." };
  }
}
