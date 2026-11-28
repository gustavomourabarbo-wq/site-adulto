import Link from "next/link";
import { Search } from "lucide-react";
import { prisma } from "@/lib/db";
import { VideoCard } from "@/components/VideoCard";

export const dynamic = "force-dynamic";

export default async function CatalogPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; q?: string; sort?: string; tier?: string }>;
}) {
  const sp = await searchParams;
  const categorySlug = sp.category || "all";
  const q = sp.q?.trim() || "";
  const sort = sp.sort || "recent";
  const tier = sp.tier?.toUpperCase() || "";

  const where: Record<string, unknown> = { status: "PUBLISHED" };
  if (categorySlug !== "all") where.category = { slug: categorySlug };
  if (["FREE", "BASIC", "PREMIUM", "VIP"].includes(tier)) where.requiredTier = tier;
  if (sort === "exclusive") where.isExclusive = true;
  if (q) {
    where.OR = [
      { title: { contains: q } },
      { description: { contains: q } },
      { producerName: { contains: q } },
    ];
  }

  const orderBy =
    sort === "popular" ? { viewsCount: "desc" as const } : { publishedAt: "desc" as const };

  const [categories, videos] = await Promise.all([
    prisma.category.findMany({ orderBy: { sortOrder: "asc" } }),
    prisma.video.findMany({ where, include: { category: true }, orderBy, take: 48 }),
  ]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
      <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="font-serif text-3xl font-semibold text-white">Catálogo Noirvé</h1>
          <p className="mt-1 text-xs text-zinc-400">
            {videos.length} título(s) encontrado(s)
          </p>
        </div>

        <form method="GET" className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Search className="absolute top-2.5 left-3 h-4 w-4 text-zinc-500" />
            <input
              type="text"
              name="q"
              defaultValue={q}
              placeholder="Buscar título ou produtor..."
              className="w-56 rounded-xl border border-white/10 bg-[#111116] py-2 pr-3 pl-9 text-xs text-white outline-none focus:border-rose-500"
            />
          </div>

          <select
            name="category"
            defaultValue={categorySlug}
            className="rounded-xl border border-white/10 bg-[#111116] px-3 py-2 text-xs text-zinc-200"
          >
            <option value="all">Todas Categorias</option>
            {categories.map((c) => (
              <option key={c.id} value={c.slug}>
                {c.name}
              </option>
            ))}
          </select>

          <select
            name="tier"
            defaultValue={tier}
            className="rounded-xl border border-white/10 bg-[#111116] px-3 py-2 text-xs text-zinc-200"
          >
            <option value="">Todos os Níveis</option>
            <option value="FREE">FREE</option>
            <option value="BASIC">BASIC</option>
            <option value="PREMIUM">PREMIUM</option>
            <option value="VIP">VIP</option>
          </select>

          <select
            name="sort"
            defaultValue={sort}
            className="rounded-xl border border-white/10 bg-[#111116] px-3 py-2 text-xs text-zinc-200"
          >
            <option value="recent">Mais Recentes</option>
            <option value="popular">Mais Populares</option>
            <option value="exclusive">Exclusivos</option>
          </select>

          <button
            type="submit"
            className="cursor-pointer rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-500"
          >
            Filtrar
          </button>
          {(q || categorySlug !== "all" || tier || sort !== "recent") && (
            <Link href="/catalog" className="text-xs text-zinc-400 hover:text-white">
              Limpar
            </Link>
          )}
        </form>
      </div>

      {videos.length === 0 ? (
        <div className="rounded-2xl border border-white/10 bg-[#111116] p-12 text-center text-sm text-zinc-400">
          Nenhum vídeo encontrado com esses filtros.
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {videos.map((v) => (
            <VideoCard key={v.id} video={v} />
          ))}
        </div>
      )}
    </div>
  );
}
