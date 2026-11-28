import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const category = searchParams.get("category");
  const q = searchParams.get("q")?.trim();
  const tier = searchParams.get("tier")?.toUpperCase();
  const sort = searchParams.get("sort") || "recent";

  const where: Record<string, unknown> = { status: "PUBLISHED" };
  if (category && category !== "all") {
    where.category = { slug: category };
  }
  if (tier && ["FREE", "BASIC", "PREMIUM", "VIP"].includes(tier)) {
    where.requiredTier = tier;
  }
  if (q) {
    where.OR = [
      { title: { contains: q } },
      { description: { contains: q } },
      { producerName: { contains: q } },
    ];
  }
  if (sort === "exclusive") {
    where.isExclusive = true;
  }

  const orderBy =
    sort === "popular" ? { viewsCount: "desc" as const } : { publishedAt: "desc" as const };

  const videos = await prisma.video.findMany({
    where,
    include: { category: true },
    orderBy,
    take: 48,
  });

  return NextResponse.json({ videos });
}
