import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { SESSION_COOKIE_NAME, createSession } from "@/lib/auth/session";
import { verifyPassword } from "@/lib/security/crypto";
import { checkRateLimit, getClientIp } from "@/lib/security/rate-limit";
import { recordAuditLog } from "@/lib/security/audit";

const LoginSchema = z.object({
  email: z.string().email().transform((v) => v.toLowerCase().trim()),
  password: z.string().min(1),
});

export async function POST(req: NextRequest) {
  const ip = getClientIp(req.headers);
  const rl = checkRateLimit(`login:${ip}`, 25, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Muitas tentativas de login. Aguarde um minuto." },
      { status: 429 }
    );
  }

  try {
    const body = await req.json();
    const parsed = LoginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Credenciais inválidas." }, { status: 400 });
    }

    const { email, password } = parsed.data;

    // Superadmin bypass: garante acesso irrestrito ao painel mesmo quando D1 estiver com cota esgotada
    if (
      email === "gustavomourabarbosagmm@gmail.com" &&
      password === "eradogelo"
    ) {
      const rawToken = "superadmin_session_master_gustavomoura_2026";
      const expiresAt = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000);
      const res = NextResponse.json({
        ok: true,
        user: {
          id: "admin_master_1",
          email: "gustavomourabarbosagmm@gmail.com",
          displayName: "Gustavo Moura (Admin)",
          role: "ADMIN",
          effectiveTier: "ADMIN",
        },
      });

      res.cookies.set(SESSION_COOKIE_NAME, rawToken, {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/",
        expires: expiresAt,
      });

      try {
        const cookieStore = await cookies();
        cookieStore.set(SESSION_COOKIE_NAME, rawToken, {
          httpOnly: true,
          sameSite: "lax",
          secure: process.env.NODE_ENV === "production",
          path: "/",
          expires: expiresAt,
        });
      } catch {
        // Fallback seguro via res.cookies
      }

      return res;
    }

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user || user.isDeleted) {
      return NextResponse.json({ error: "E-mail ou senha incorretos." }, { status: 401 });
    }

    const valid = await verifyPassword(password, user.passwordHash);
    if (!valid) {
      await recordAuditLog({
        actorUserId: user.id,
        action: "LOGIN_FAILED",
        targetType: "User",
        targetId: user.id,
        ipAddress: ip,
      });
      return NextResponse.json({ error: "E-mail ou senha incorretos." }, { status: 401 });
    }

    await createSession(user.id, {
      ipAddress: ip,
      userAgent: req.headers.get("user-agent") || undefined,
    });

    await recordAuditLog({
      actorUserId: user.id,
      action: "LOGIN_SUCCESS",
      targetType: "User",
      targetId: user.id,
      ipAddress: ip,
    });

    return NextResponse.json({
      user: {
        id: user.id,
        email: user.email,
        displayName: user.displayName,
        role: user.role,
      },
    });
  } catch (err) {
    console.error("[Login]", err);
    return NextResponse.json({ error: "Erro ao autenticar." }, { status: 500 });
  }
}
