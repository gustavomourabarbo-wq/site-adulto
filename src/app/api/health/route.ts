import { NextResponse } from "next/server";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  let hasD1Binding = false;
  try {
    const ctx = getCloudflareContext();
    hasD1Binding = Boolean((ctx?.env as { DB?: unknown } | undefined)?.DB);
  } catch {
    hasD1Binding = false;
  }

  try {
    const plansCount = await prisma.plan.count();
    const videosCount = await prisma.video.count();
    return NextResponse.json({
      ok: true,
      hasD1Binding,
      plansCount,
      videosCount,
    });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        hasD1Binding,
        error: err instanceof Error ? err.message : "Database error",
      },
      { status: 500 }
    );
  }
}
