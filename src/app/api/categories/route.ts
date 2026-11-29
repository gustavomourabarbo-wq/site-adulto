import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const categories = await prisma.category.findMany({
      orderBy: { name: "asc" },
      select: {
        id: true,
        slug: true,
        name: true,
        sortOrder: true,
        _count: {
          select: { videos: { where: { status: "PUBLISHED" } } },
        },
      },
    });

    const mapped = categories.map((c) => ({
      id: c.id,
      slug: c.slug,
      name: c.name,
      videoCount: c._count.videos,
    }));

    return NextResponse.json({ categories: mapped });
  } catch (error) {
    console.error("Erro ao listar categorias:", error);
    return NextResponse.json({ error: "Erro ao buscar categorias." }, { status: 500 });
  }
}
