import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/session";
import { AccountClient } from "@/components/AccountClient";

export const dynamic = "force-dynamic";

export default async function AccountPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  let payments: any[] = [];
  let history: any[] = [];

  try {
    [payments, history] = await Promise.all([
      prisma.payment.findMany({
        where: { userId: user.id },
        include: {
          subscription: {
            select: {
              billingCycle: true,
              plan: { select: { name: true } },
            },
          },
        },
        orderBy: { createdAt: "desc" },
        take: 20,
      }),
      prisma.watchHistory.findMany({
        where: { userId: user.id },
        include: { video: { select: { slug: true, title: true } } },
        orderBy: { watchedAt: "desc" },
        take: 20,
      }),
    ]);
  } catch (err) {
    console.warn("[AccountPage] D1 temporariamente indisponível:", err);
  }

  return (
    <AccountClient
      user={{
        id: user.id,
        email: user.email,
        displayName: user.displayName,
        role: user.role,
        effectiveTier: user.effectiveTier,
        emailVerifiedAt: user.emailVerifiedAt?.toISOString() ?? null,
        activeSubscription: user.activeSubscription
          ? {
              ...user.activeSubscription,
              currentPeriodEnd:
                user.activeSubscription.currentPeriodEnd?.toISOString() ?? null,
            }
          : null,
      }}
      payments={payments.map((p) => ({
        id: p.id,
        amountCents: p.amountCents,
        currency: p.currency,
        status: p.status,
        gatewayProvider: p.gatewayProvider,
        planName: p.subscription?.plan?.name ?? null,
        billingCycle: p.subscription?.billingCycle ?? null,
        createdAt: p.createdAt.toISOString(),
        paidAt: p.paidAt?.toISOString() ?? null,
      }))}
      history={history.map((h) => ({
        videoSlug: h.video.slug,
        videoTitle: h.video.title,
        watchedAt: h.watchedAt.toISOString(),
      }))}
    />
  );
}
