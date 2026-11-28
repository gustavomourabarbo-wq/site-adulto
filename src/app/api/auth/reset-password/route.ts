import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { generateRandomToken, hashPassword, sha256Hex } from "@/lib/security/crypto";
import { checkRateLimit, getClientIp } from "@/lib/security/rate-limit";

const ForgotSchema = z.object({
  email: z.string().email().transform((v) => v.toLowerCase().trim()),
});

const ResetSchema = z.object({
  token: z.string().min(10),
  newPassword: z.string().min(8).max(128),
});

export async function POST(req: NextRequest) {
  const ip = getClientIp(req.headers);
  const rl = checkRateLimit(`forgot:${ip}`, 10, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Aguarde antes de tentar novamente." }, { status: 429 });
  }

  const body = await req.json().catch(() => ({}));
  if ("token" in body && "newPassword" in body) {
    const parsed = ResetSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Dados inválidos para redefinição." }, { status: 400 });
    }
    const tokenHash = sha256Hex(parsed.data.token);
    const record = await prisma.verificationToken.findUnique({ where: { tokenHash } });
    if (!record || record.type !== "PASSWORD_RESET" || record.usedAt || record.expiresAt < new Date()) {
      return NextResponse.json({ error: "Token inválido ou expirado." }, { status: 400 });
    }

    const passwordHash = await hashPassword(parsed.data.newPassword);
    await prisma.$transaction([
      prisma.user.update({ where: { id: record.userId }, data: { passwordHash } }),
      prisma.verificationToken.update({ where: { id: record.id }, data: { usedAt: new Date() } }),
      prisma.session.deleteMany({ where: { userId: record.userId } }),
    ]);
    return NextResponse.json({ ok: true, message: "Senha redefinida com sucesso." });
  }

  const parsed = ForgotSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "E-mail inválido." }, { status: 400 });
  }

  const user = await prisma.user.findUnique({ where: { email: parsed.data.email } });
  if (user && !user.isDeleted) {
    const rawToken = generateRandomToken(24);
    await prisma.verificationToken.create({
      data: {
        userId: user.id,
        type: "PASSWORD_RESET",
        tokenHash: sha256Hex(rawToken),
        expiresAt: new Date(Date.now() + 60 * 60 * 1000),
      },
    });
    return NextResponse.json({
      ok: true,
      message: "Se o e-mail existir, enviamos instruções de recuperação.",
      devResetToken: process.env.NODE_ENV !== "production" ? rawToken : undefined,
    });
  }

  return NextResponse.json({
    ok: true,
    message: "Se o e-mail existir, enviamos instruções de recuperação.",
  });
}
