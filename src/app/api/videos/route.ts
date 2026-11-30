import { NextRequest, NextResponse } from "next/server";
import { getResilientVideos } from "@/lib/cached-data";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const category = searchParams.get("category") || "all";
    const q = searchParams.get("q")?.trim() || "";
    const tier = searchParams.get("tier")?.toUpperCase();
    const sort = searchParams.get("sort") || "recent";

    const videos = await getResilientVideos({
      categorySlug: category,
      q,
      tier: tier && ["FREE", "BASIC", "PREMIUM", "VIP"].includes(tier) ? tier : undefined,
      sort,
      take: 48,
    });

    return NextResponse.json({ videos });
  } catch (error) {
    console.error("Erro ao listar vídeos:", error);
    return NextResponse.json({ videos: [] });
  }
}
