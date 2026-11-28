import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { AGE_COOKIE_NAME, getCurrentUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db";

export async function POST() {
  const cookieStore = await cookies();
  cookieStore.set(AGE_COOKIE_NAME, "true", {
    httpOnly: false,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });

  const user = await getCurrentUser();
  if (user && !user.ageVerifiedAt) {
    await prisma.user.update({
      where: { id: user.id },
      data: { ageVerifiedAt: new Date() },
    });
  }

  return NextResponse.json({ ok: true });
}
