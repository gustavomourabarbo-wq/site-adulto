import { NextResponse } from "next/server";
import { AuthUser, getCurrentUser } from "@/lib/auth/session";

export async function requireAdmin(): Promise<
  { user: AuthUser; error: null } | { user: null; error: NextResponse }
> {
  const user = await getCurrentUser();
  if (!user) {
    return {
      user: null,
      error: NextResponse.json({ error: "Não autenticado." }, { status: 401 }),
    };
  }
  if (user.role !== "ADMIN") {
    return {
      user: null,
      error: NextResponse.json({ error: "Acesso restrito a administradores." }, { status: 403 }),
    };
  }
  return { user, error: null };
}
