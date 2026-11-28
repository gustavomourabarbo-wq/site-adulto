import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { destroySession, getCurrentUser } from "@/lib/auth/session";
import { recordAuditLog } from "@/lib/security/audit";
import { getClientIp } from "@/lib/security/rate-limit";

export async function DELETE(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  }

  const ip = getClientIp(req.headers);
  await prisma.$transaction([
    prisma.user.update({
      where: { id: user.id },
      data: {
        isDeleted: true,
        deletedAt: new Date(),
        email: `deleted-${user.id}@anonymized.local`,
        displayName: "Conta Excluída",
      },
    }),
    prisma.session.deleteMany({ where: { userId: user.id } }),
    prisma.subscription.updateMany({
      where: { userId: user.id, status: "ACTIVE" },
      data: { cancelAtPeriodEnd: true, canceledAt: new Date() },
    }),
  ]);

  await recordAuditLog({
    actorUserId: user.id,
    action: "ACCOUNT_DELETED_LGPD",
    targetType: "User",
    targetId: user.id,
    ipAddress: ip,
  });

  await destroySession();
  return NextResponse.json({ ok: true });
}
