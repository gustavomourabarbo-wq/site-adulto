import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/admin-guard";

const CreateCouponSchema = z.object({
  code: z.string().min(3).max(32).transform((v) => v.toUpperCase().trim()),
  discountPercent: z.number().int().min(1).max(90),
  maxUses: z.number().int().min(1).optional(),
});

export async function GET() {
  const { error } = await requireAdmin();
  if (error) return error;
  const coupons = await prisma.coupon.findMany({ orderBy: { createdAt: "desc" } });
  return NextResponse.json({ coupons });
}

export async function POST(req: NextRequest) {
  const { error } = await requireAdmin();
  if (error) return error;

  const body = await req.json().catch(() => ({}));
  const parsed = CreateCouponSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Cupom inválido." }, { status: 400 });
  }

  const coupon = await prisma.coupon.create({
    data: {
      code: parsed.data.code,
      discountPercent: parsed.data.discountPercent,
      maxUses: parsed.data.maxUses ?? null,
    },
  });

  return NextResponse.json({ coupon }, { status: 201 });
}
