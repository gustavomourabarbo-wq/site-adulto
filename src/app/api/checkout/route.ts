import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/session";
import { getPaymentGateway } from "@/lib/payments";
import { checkRateLimit, getClientIp } from "@/lib/security/rate-limit";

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

    const plan = await prisma.plan.findUnique({ where: { slug: parsed.data.planSlug } });
    if (!plan || !plan.isActive) {
      return NextResponse.json({ error: "Plano não encontrado." }, { status: 404 });
    }

    let amountCents =
      parsed.data.billingCycle === "ANNUAL" ? plan.annualPriceCents : plan.monthlyPriceCents;

    let couponId: string | undefined;
    if (parsed.data.couponCode) {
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
      } else {
        return NextResponse.json({ error: "Cupom inválido ou expirado." }, { status: 400 });
      }
    }

    const gateway = getPaymentGateway("s6xpay");
    const subscription = await prisma.subscription.create({
      data: {
        userId: user.id,
        planId: plan.id,
        gatewayProvider: gateway.provider,
        billingCycle: parsed.data.billingCycle,
        status: "PENDING",
      },
    });

    const payment = await prisma.payment.create({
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

    const appUrl =
      process.env.NEXT_PUBLIC_APP_URL || "https://noirve.online";
    const session = await gateway.createCheckoutSession({
      userId: user.id,
      userEmail: user.email,
      planId: plan.id,
      planSlug: plan.slug,
      planName: plan.name,
      billingCycle: parsed.data.billingCycle,
      amountCents,
      currency: parsed.data.currency,
      trialDays: plan.trialDays,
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
      planSlug: plan.slug,
      planName: plan.name,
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
