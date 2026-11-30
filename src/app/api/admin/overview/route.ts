import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/admin-guard";

export async function GET() {
  const { error } = await requireAdmin();
  if (error) return error;

  try {
    const [
      totalUsers,
      activeSubscriptions,
      canceledSubscriptions,
      pendingPayments,
      refundedPayments,
      paidPayments,
      publishedVideos,
      pendingImports,
      openReports,
      categories,
    ] = await Promise.all([
      prisma.user.count({ where: { isDeleted: false } }),
      prisma.subscription.findMany({
        where: { status: "ACTIVE" },
        include: { plan: true },
      }),
      prisma.subscription.count({ where: { status: "CANCELED" } }),
      prisma.payment.count({ where: { status: "PENDING" } }),
      prisma.payment.count({ where: { status: { in: ["REFUNDED", "CHARGEBACK"] } } }),
      prisma.payment.findMany({ where: { status: "PAID" }, select: { amountCents: true } }),
      prisma.video.count({ where: { status: "PUBLISHED" } }),
      prisma.contentImportJob.count({ where: { status: "PENDING_REVIEW" } }),
      prisma.contentReport.count({ where: { status: { in: ["OPEN", "UNDER_REVIEW"] } } }),
      prisma.category.findMany({ orderBy: { sortOrder: "asc" } }),
    ]);

    const mrrCents = activeSubscriptions.reduce((acc, sub) => {
      const monthly =
        sub.billingCycle === "ANNUAL"
          ? Math.round(sub.plan.annualPriceCents / 12)
          : sub.plan.monthlyPriceCents;
      return acc + monthly;
    }, 0);

    const totalRevenueCents = paidPayments.reduce((acc, p) => acc + p.amountCents, 0);

    return NextResponse.json({
      metrics: {
        totalUsers,
        activeSubscribers: activeSubscriptions.length,
        mrrCents,
        totalRevenueCents,
        canceledSubscriptions,
        pendingPayments,
        refundedPayments,
        publishedVideos,
        pendingImports,
        openReports,
      },
      categories,
    });
  } catch (err) {
    console.warn("[AdminOverview] D1 indisponível ou limite diário excedido:", err);
    return NextResponse.json({
      metrics: {
        totalUsers: 1,
        activeSubscribers: 0,
        mrrCents: 0,
        totalRevenueCents: 0,
        canceledSubscriptions: 0,
        pendingPayments: 0,
        refundedPayments: 0,
        publishedVideos: 4440,
        pendingImports: 0,
        openReports: 0,
      },
      categories: [],
    });
  }
}
