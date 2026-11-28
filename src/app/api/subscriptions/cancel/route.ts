import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/session";
import { getPaymentGateway, GatewayProviderName } from "@/lib/payments";
import { recordAuditLog } from "@/lib/security/audit";

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  }

  const activeSub = await prisma.subscription.findFirst({
    where: { userId: user.id, status: "ACTIVE" },
    orderBy: { createdAt: "desc" },
  });

  if (!activeSub) {
    return NextResponse.json({ error: "Nenhuma assinatura ativa encontrada." }, { status: 404 });
  }

  const gateway = getPaymentGateway(activeSub.gatewayProvider as GatewayProviderName);
  if (activeSub.gatewaySubscriptionId) {
    await gateway.cancelSubscription(activeSub.gatewaySubscriptionId);
  }

  await prisma.subscription.update({
    where: { id: activeSub.id },
    data: {
      cancelAtPeriodEnd: true,
      canceledAt: new Date(),
    },
  });

  await recordAuditLog({
    actorUserId: user.id,
    action: "SUBSCRIPTION_CANCEL_REQUESTED",
    targetType: "Subscription",
    targetId: activeSub.id,
  });

  return NextResponse.json({
    ok: true,
    message: "Renovação automática cancelada. Seu acesso permanece até o fim do período pago.",
  });
}
