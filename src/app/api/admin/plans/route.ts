import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/admin-guard";
import { recordAuditLog } from "@/lib/security/audit";

const UpdatePlanSchema = z.object({
  id: z.string().min(1),
  monthlyPriceCents: z.number().int().min(100),
  annualPriceCents: z.number().int().min(100),
  trialDays: z.number().int().min(0).max(30).default(0),
  isActive: z.boolean().default(true),
});

export async function GET() {
  const { error } = await requireAdmin();
  if (error) return error;
  const plans = await prisma.plan.findMany({ orderBy: { sortOrder: "asc" } });
  return NextResponse.json({ plans });
}

export async function PATCH(req: NextRequest) {
  const { user, error } = await requireAdmin();
  if (error) return error;

  const body = await req.json().catch(() => ({}));
  const parsed = UpdatePlanSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Dados de plano inválidos." }, { status: 400 });
  }

  const updated = await prisma.plan.update({
    where: { id: parsed.data.id },
    data: {
      monthlyPriceCents: parsed.data.monthlyPriceCents,
      annualPriceCents: parsed.data.annualPriceCents,
      trialDays: parsed.data.trialDays,
      isActive: parsed.data.isActive,
    },
  });

  await recordAuditLog({
    actorUserId: user!.id,
    action: "PLAN_UPDATED",
    targetType: "Plan",
    targetId: updated.id,
    details: parsed.data,
  });

  return NextResponse.json({ plan: updated });
}
