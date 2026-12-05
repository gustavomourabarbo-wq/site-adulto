import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/session";
import { getPaymentGateway } from "@/lib/payments";
import { checkRateLimit, getClientIp } from "@/lib/security/rate-limit";
import { FALLBACK_PLANS } from "@/lib/data/fallback-data";
import { S6XPAY_FALLBACK_URLS } from "@/lib/payments/client-checkout";

const CheckoutSchema = z.object({
  planSlug: z.string().min(1),
  billingCycle: z.enum(["MONTHLY", "ANNUAL"]).default("MONTHLY"),
  currency: z.enum(["USD", "EUR", "BRL"]).default("USD"),
  couponCode: z.string().optional(),
});

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Faça login para assinar." }, { status: 401 });
    }

    const ip = getClientIp(req.headers);
    const rl = checkRateLimit(`checkout:${user.id}:${ip}`, 15, 60_000);
    if (!rl.allowed) {
      return NextResponse.json({ error: "Muitas tentativas. Aguarde." }, { status: 429 });
    }

    const body = await req.json().catch(() => ({}));
    const parsed = CheckoutSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Dados de checkout inválidos." }, { status: 400 });
    }

    let plan = null;
    try {
      plan = await prisma.plan.findUnique({ where: { slug: parsed.data.planSlug } });
    } catch {
      // Fallback para planos em memória se D1 estiver com cota esgotada
    }

    const fallbackPlan = FALLBACK_PLANS.find((p) => p.slug === parsed.data.planSlug) || FALLBACK_PLANS[0];
    const activePlan = plan || fallbackPlan;

    let amountCents =
      parsed.data.billingCycle === "ANNUAL"
        ? activePlan.annualPriceCents
        : activePlan.monthlyPriceCents;

    let couponId: string | undefined;
    if (parsed.data.couponCode) {
      try {
        const code = parsed.data.couponCode.trim().toUpperCase();
        const coupon = await prisma.coupon.findUnique({ where: { code } });
        const now = new Date();
        if (
          coupon &&
          coupon.isActive &&
          coupon.validFrom <= now &&
          (!coupon.validUntil || coupon.validUntil >= now) &&
          (!coupon.maxUses || coupon.currentUses < coupon.maxUses)
        ) {
          amountCents = Math.max(
            100,
            Math.round(amountCents * (1 - coupon.discountPercent / 100))
          );
          couponId = coupon.id;
        }
      } catch {
        // Ignora falha de cupom se D1 estiver offline
      }
    }

    const gateway = getPaymentGateway("s6xpay");
    let subscription = null;
    let payment = null;

    try {
      subscription = await prisma.subscription.create({
        data: {
          userId: user.id,
          planId: activePlan.id,
          gatewayProvider: gateway.provider,
          billingCycle: parsed.data.billingCycle,
          status: "PENDING",
        },
      });

      payment = await prisma.payment.create({
        data: {
          userId: user.id,
          subscriptionId: subscription.id,
          couponId,
          gatewayProvider: gateway.provider,
          amountCents,
          currency: parsed.data.currency,
          status: "PENDING",
        },
      });
    } catch (err) {
      console.warn("[Checkout] Falha ao registrar no D1 (cota diária excedida), usando fallback S6XPay direto:", err);
    }

    const fallbackUrl =
      S6XPAY_FALLBACK_URLS[`${activePlan.slug}_${parsed.data.billingCycle}`] ||
      S6XPAY_FALLBACK_URLS.premium_MONTHLY;

    if (!subscription || !payment) {
      return NextResponse.json({
        subscriptionId: `sub_fb_${Date.now()}`,
        paymentId: `pay_fb_${Date.now()}`,
        amountCents,
        currency: parsed.data.currency,
        planSlug: activePlan.slug,
        planName: activePlan.name,
        billingCycle: parsed.data.billingCycle,
        provider: "s6xpay",
        checkoutUrl: fallbackUrl,
        isSandbox: false,
      });
    }

    const appUrl =
      process.env.NEXT_PUBLIC_APP_URL || "https://www.noirve.site";
    const session = await gateway.createCheckoutSession({
      userId: user.id,
      userEmail: user.email,
      planId: activePlan.id,
      planSlug: activePlan.slug,
      planName: activePlan.name,
      billingCycle: parsed.data.billingCycle,
      amountCents,
      currency: parsed.data.currency,
      trialDays: activePlan.trialDays,
      couponCode: parsed.data.couponCode,
      successUrl: `${appUrl}/account?checkout=pending`,
      cancelUrl: `${appUrl}/#planos`,
      subscriptionId: subscription.id,
    });

    return NextResponse.json({
      subscriptionId: subscription.id,
      paymentId: payment.id,
      amountCents,
      currency: parsed.data.currency,
      planSlug: activePlan.slug,
      planName: activePlan.name,
      billingCycle: parsed.data.billingCycle,
      provider: session.provider,
      checkoutUrl: session.checkoutUrl,
      isSandbox: session.isSandbox,
      notice: session.notice,
    });
  } catch (err: unknown) {
    console.error("Erro no processamento do checkout:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Erro interno ao gerar checkout." },
      { status: 500 }
    );
  }
}
