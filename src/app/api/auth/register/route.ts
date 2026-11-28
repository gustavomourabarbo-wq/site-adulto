import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { createSession } from "@/lib/auth/session";
import { generateRandomToken, hashPassword, sha256Hex } from "@/lib/security/crypto";
import { checkRateLimit, getClientIp } from "@/lib/security/rate-limit";
import { recordAuditLog } from "@/lib/security/audit";

const RegisterSchema = z.object({
  email: z.string().email("E-mail inválido.").transform((v) => v.toLowerCase().trim()),
  password: z.string().min(8, "A senha deve ter no mínimo 8 caracteres.").max(128),
  displayName: z.string().min(2, "Nome deve ter ao menos 2 caracteres.").max(60).trim(),
  ageConfirmed: z.literal(true, {
    errorMap: () => ({ message: "Você deve confirmar ter 18 anos ou mais." }),
  }),
});

export async function POST(req: NextRequest) {
  const ip = getClientIp(req.headers);
  const rl = checkRateLimit(`register:${ip}`, 15, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Muitas tentativas. Aguarde um minuto." },
      { status: 429 }
    );
  }

  try {
    const body = await req.json();
    const parsed = RegisterSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Dados inválidos." },
        { status: 400 }
      );
    }

    const { email, password, displayName } = parsed.data;
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json(
        { error: "Este e-mail já está cadastrado." },
        { status: 409 }
      );
    }

    const passwordHash = await hashPassword(password);
    const user = await prisma.user.create({
      data: {
        email,
        passwordHash,
        displayName,
        role: "FREE",
        ageVerifiedAt: new Date(),
      },
    });

    const rawVerifyToken = generateRandomToken(24);
    await prisma.verificationToken.create({
      data: {
        userId: user.id,
        type: "EMAIL_VERIFY",
        tokenHash: sha256Hex(rawVerifyToken),
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
      },
    });

    await createSession(user.id, {
      ipAddress: ip,
      userAgent: req.headers.get("user-agent") || undefined,
    });

    await recordAuditLog({
      actorUserId: user.id,
      action: "USER_REGISTERED",
      targetType: "User",
      targetId: user.id,
      ipAddress: ip,
    });

    return NextResponse.json(
      {
        user: {
          id: user.id,
          email: user.email,
          displayName: user.displayName,
          role: user.role,
        },
        devVerificationToken:
          process.env.NODE_ENV !== "production" ? rawVerifyToken : undefined,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("[Register]", err);
    return NextResponse.json({ error: "Erro interno ao criar conta." }, { status: 500 });
  }
}
