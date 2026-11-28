import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/admin-guard";

const ResolveReportSchema = z.object({
  id: z.string().min(1),
  status: z.enum(["UNDER_REVIEW", "RESOLVED_REMOVED", "DISMISSED"]),
});

export async function GET() {
  const { error } = await requireAdmin();
  if (error) return error;

  const reports = await prisma.contentReport.findMany({
    include: { video: { select: { id: true, title: true, slug: true, status: true } } },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json({ reports });
}

export async function PATCH(req: NextRequest) {
  const { user, error } = await requireAdmin();
  if (error) return error;

  const body = await req.json().catch(() => ({}));
  const parsed = ResolveReportSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Dados inválidos." }, { status: 400 });
  }

  const report = await prisma.contentReport.update({
    where: { id: parsed.data.id },
    data: {
      status: parsed.data.status,
      resolvedById: user!.id,
      resolvedAt: new Date(),
    },
  });

  if (parsed.data.status === "RESOLVED_REMOVED") {
    await prisma.video.update({
      where: { id: report.videoId },
      data: { status: "REMOVED" },
    });
  }

  return NextResponse.json({ report });
}
