import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { GatewayProviderName, getPaymentGateway } from "@/lib/payments";
import { recordAuditLog } from "@/lib/security/audit";

const ALLOWED_PROVIDERS = new Set(["s6xpay", "ccbill", "segpay", "verotel", "sandbox"]);

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ provider: string }> }
) {
  const { provider } = await context.params;
  if (!ALLOWED_PROVIDERS.has(provider)) {
    return NextResponse.json({ error: "Provedor inválido." }, { status: 400 });
  }

  if (provider === "sandbox" && process.env.NODE_ENV === "production") {
    return NextResponse.json({ error: "Sandbox desabilitado em produção." }, { status: 403 });
  }

  const rawBody = await req.text();
  const gateway = getPaymentGateway(provider as GatewayProviderName);
  const parsed = await gateway.verifyAndParseWebhook(rawBody, req.headers);

  // Nunca conceder acesso sem assinatura válida do gateway
  if (!parsed.signatureValid) {
    await prisma.webhookEvent.create({
      data: {
        provider,
        eventId: `${parsed.eventId}-invalid-${Date.now()}`,
        eventType: parsed.eventType,
        payloadJson: rawBody.slice(0, 10000),
        signatureValid: false,
        status: "FAILED",
        errorMessage: "Assinatura de webhook inválida.",
      },
    });
    return NextResponse.json({ error: "Assinatura inválida." }, { status: 401 });
  }

  // Idempotência: ignora eventos já processados
  const existing = await prisma.webhookEvent.findUnique({
    where: { eventId: parsed.eventId },
  });
  if (existing) {
    return NextResponse.json({ ok: true, idempotent: true });
  }

  await prisma.$transaction(async (tx) => {
    await tx.webhookEvent.create({
      data: {
        provider,
        eventId: parsed.eventId,
        eventType: parsed.eventType,
        payloadJson: rawBody.slice(0, 10000),
        signatureValid: true,
        status: "PROCESSED",
        processedAt: new Date(),
      },
    });

    const sub = parsed.subscriptionId
      ? await tx.subscription.findUnique({ where: { id: parsed.subscriptionId } })
      : parsed.gatewaySubscriptionId
      ? await tx.subscription.findUnique({
          where: { gatewaySubscriptionId: parsed.gatewaySubscriptionId },
        })
      : null;

    if (!sub) return;

    const now = new Date();
    const periodMs =
      sub.planId === "plan_trial7"
        ? 7 * 24 * 60 * 60 * 1000
        : sub.billingCycle === "ANNUAL"
        ? 365 * 24 * 60 * 60 * 1000
        : 30 * 24 * 60 * 60 * 1000;

    if (
      parsed.eventType === "SUBSCRIPTION_ACTIVATED" ||
      parsed.eventType === "SUBSCRIPTION_RENEWED"
    ) {
      await tx.subscription.update({
        where: { id: sub.id },
        data: {
          status: "ACTIVE",
          gatewaySubscriptionId:
            parsed.gatewaySubscriptionId || sub.gatewaySubscriptionId || `gw_${sub.id}`,
          currentPeriodStart: now,
          currentPeriodEnd: new Date(now.getTime() + periodMs),
          cancelAtPeriodEnd: false,
        },
      });

      await tx.user.update({
        where: { id: sub.userId },
        data: { role: "SUBSCRIBER" },
      });

      const pendingPayment = await tx.payment.findFirst({
        where: { subscriptionId: sub.id, status: "PENDING" },
        orderBy: { createdAt: "desc" },
      });
      if (pendingPayment) {
        await tx.payment.update({
          where: { id: pendingPayment.id },
          data: {
            status: "PAID",
            paidAt: now,
            gatewayTransactionId:
              parsed.gatewayTransactionId || `tx_${Date.now()}`,
          },
        });
        if (pendingPayment.couponId) {
          await tx.coupon.update({
            where: { id: pendingPayment.couponId },
            data: { currentUses: { increment: 1 } },
          });
        }
      } else {
        await tx.payment.create({
          data: {
            userId: sub.userId,
            subscriptionId: sub.id,
            gatewayProvider: provider,
            gatewayTransactionId: parsed.gatewayTransactionId || `tx_${Date.now()}`,
            amountCents: parsed.amountCents ?? 0,
            currency: parsed.currency || "USD",
            status: "PAID",
            paidAt: now,
          },
        });
      }
    } else if (parsed.eventType === "SUBSCRIPTION_CANCELED") {
      await tx.subscription.update({
        where: { id: sub.id },
        data: { status: "CANCELED", canceledAt: now, cancelAtPeriodEnd: true },
      });
    } else if (
      parsed.eventType === "PAYMENT_REFUNDED" ||
      parsed.eventType === "PAYMENT_CHARGEBACK"
    ) {
      await tx.subscription.update({
        where: { id: sub.id },
        data: { status: "REFUNDED", canceledAt: now },
      });
      if (parsed.gatewayTransactionId) {
        await tx.payment.updateMany({
          where: { gatewayTransactionId: parsed.gatewayTransactionId },
          data: {
            status:
              parsed.eventType === "PAYMENT_CHARGEBACK" ? "CHARGEBACK" : "REFUNDED",
            refundedAt: now,
          },
        });
      }
    }
  });

  await recordAuditLog({
    action: `WEBHOOK_${parsed.eventType}`,
    targetType: "WebhookEvent",
    targetId: parsed.eventId,
    details: { provider, subscriptionId: parsed.subscriptionId },
  });

  return NextResponse.json({ ok: true });
}
