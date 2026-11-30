import { NextResponse } from "next/server";
import { getResilientCategories } from "@/lib/cached-data";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const categories = await getResilientCategories();

    const mapped = categories.map((c) => ({
      id: c.id,
      slug: c.slug,
      name: c.name,
      videoCount: c.count || c._count?.videos || 0,
    }));

    return NextResponse.json({ categories: mapped });
  } catch (error) {
    console.error("Erro ao listar categorias:", error);
    return NextResponse.json({ categories: [] });
  }
}
