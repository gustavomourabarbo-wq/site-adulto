import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/session";
import { checkRateLimit, getClientIp } from "@/lib/security/rate-limit";

const ReportSchema = z.object({
  videoId: z.string().min(1),
  reporterEmail: z.string().email(),
  reason: z.enum(["COPYRIGHT", "NON_CONSENSUAL", "UNDERAGE_CONCERN", "ILLEGAL", "OTHER"]),
  details: z.string().min(10).max(2000),
});

export async function POST(req: NextRequest) {
  const ip = getClientIp(req.headers);
  const rl = checkRateLimit(`report:${ip}`, 10, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Limite de envios atingido." }, { status: 429 });
  }

  const body = await req.json().catch(() => ({}));
  const parsed = ReportSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Preencha todos os campos da denúncia." }, { status: 400 });
  }

  const user = await getCurrentUser();
  const report = await prisma.contentReport.create({
    data: {
      videoId: parsed.data.videoId,
      reporterEmail: parsed.data.reporterEmail,
      reporterUserId: user?.id ?? null,
      reason: parsed.data.reason,
      details: parsed.data.details,
    },
  });

  return NextResponse.json({ ok: true, reportId: report.id }, { status: 201 });
}
