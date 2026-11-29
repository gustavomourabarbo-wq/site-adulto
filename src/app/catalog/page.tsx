import Link from "next/link";
import { Search } from "lucide-react";
import { prisma } from "@/lib/db";
import { VideoCard } from "@/components/VideoCard";
import { CategoriesMenu } from "@/components/CategoriesMenu";
import { resolveCategorySlug } from "@/lib/categories";

export const dynamic = "force-dynamic";

export default async function CatalogPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; q?: string; sort?: string; tier?: string }>;
}) {
  const sp = await searchParams;
  const rawCategorySlug = sp.category || "all";
  const categorySlug = resolveCategorySlug(rawCategorySlug);
  const q = sp.q?.trim() || "";
  const sort = sp.sort || "recent";
  const tier = sp.tier?.toUpperCase() || "";

  // Busca todas as categorias para filtros e mapeamento
  const categories = await prisma.category.findMany({
    orderBy: { name: "asc" },
  });

  const matchedCat =
    categorySlug !== "all"
      ? categories.find(
          (c) =>
            c.slug.toLowerCase() === categorySlug.toLowerCase() ||
            c.slug.toLowerCase() === rawCategorySlug.toLowerCase() ||
            c.name.toLowerCase() === rawCategorySlug.toLowerCase() ||
            c.id === rawCategorySlug
        )
      : null;

  // Filtra apenas vídeos publicados com streaming oficial (embed) funcional
  const conditions: Array<Record<string, unknown>> = [
    { status: "PUBLISHED" },
    { storageProvider: "embed" },
  ];

  if (categorySlug !== "all") {
    if (matchedCat) {
      conditions.push({
        OR: [
          { categoryId: matchedCat.id },
          { tagsJson: { contains: matchedCat.slug } },
          { tagsJson: { contains: rawCategorySlug } },
          { tagsJson: { contains: matchedCat.name.toLowerCase() } },
          { title: { contains: matchedCat.name } },
        ],
      });
    } else {
      conditions.push({
        OR: [
          { tagsJson: { contains: categorySlug } },
          { tagsJson: { contains: rawCategorySlug } },
          { title: { contains: rawCategorySlug } },
        ],
      });
    }
  }

  if (["FREE", "BASIC", "PREMIUM", "VIP"].includes(tier)) {
    conditions.push({ requiredTier: tier });
  }

  if (sort === "exclusive") {
    conditions.push({ isExclusive: true });
  }

  if (q) {
    conditions.push({
      OR: [
        { title: { contains: q } },
        { description: { contains: q } },
        { producerName: { contains: q } },
      ],
    });
  }

  const where = conditions.length === 1 ? conditions[0] : { AND: conditions };

  const orderBy =
    sort === "popular" ? { viewsCount: "desc" as const } : { publishedAt: "desc" as const };

  const videos = await prisma.video.findMany({
    where,
    include: { category: true },
    orderBy,
    take: 60,
  });

  return (
    <div className="mx-auto max-w-7xl px-3 sm:px-6 py-6 sm:py-8 bg-[#000000] text-white min-h-screen">
      <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-end md:justify-between border-b border-[#222222] pb-4">
        <div>
          <h1 className="font-sans text-xl sm:text-2xl font-black uppercase tracking-wider text-white">
            {matchedCat ? `Catálogo — ${matchedCat.name}` : "Catálogo de Vídeos"}
          </h1>
          <p className="mt-1 text-xs text-zinc-400">
            {videos.length} vídeo(s) encontrado(s)
            {matchedCat && <span className="text-[#ff9000] ml-1 font-semibold">• Categoria: {matchedCat.name}</span>}
          </p>
        </div>

        <form method="GET" className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-2 sm:gap-2.5 w-full md:w-auto">
          <div className="relative w-full sm:w-56">
            <Search className="absolute top-2.5 left-3 h-4 w-4 text-zinc-400" />
            <input
              type="text"
              name="q"
              defaultValue={q}
              placeholder="Buscar título ou estúdio..."
              className="w-full rounded-full border border-[#2b2b2b] bg-[#1a1a1a] py-2 pr-3 pl-9 text-xs text-white placeholder-zinc-500 outline-none focus:border-[#ff9000]"
            />
          </div>

          <div className="grid grid-cols-2 gap-2 w-full sm:flex sm:w-auto">
            <select
              name="category"
              defaultValue={matchedCat?.slug || categorySlug}
              className="rounded-lg border border-[#2b2b2b] bg-[#1a1a1a] px-3 py-2 text-xs text-zinc-200 outline-none focus:border-[#ff9000]"
            >
              <option value="all">Todas as Categorias ({categories.length})</option>
              {categories.map((c) => (
                <option key={c.id} value={c.slug}>
                  {c.name}
                </option>
              ))}
            </select>

            <select
              name="tier"
              defaultValue={tier}
              className="rounded-lg border border-[#2b2b2b] bg-[#1a1a1a] px-3 py-2 text-xs text-zinc-200 outline-none focus:border-[#ff9000]"
            >
              <option value="">Planos</option>
              <option value="FREE">Grátis (FREE)</option>
              <option value="BASIC">BASIC</option>
              <option value="PREMIUM">PREMIUM</option>
              <option value="VIP">VIP</option>
            </select>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <select
              name="sort"
              defaultValue={sort}
              className="flex-1 sm:flex-none rounded-lg border border-[#2b2b2b] bg-[#1a1a1a] px-3 py-2 text-xs text-zinc-200 outline-none focus:border-[#ff9000]"
            >
              <option value="recent">Mais Recentes</option>
              <option value="popular">Mais Populares</option>
              <option value="exclusive">Exclusivos</option>
            </select>

            <button
              type="submit"
              className="flex-1 sm:flex-none cursor-pointer rounded-full bg-[#ff9000] px-4 py-2 text-xs font-bold text-black uppercase tracking-wider hover:bg-[#ffa31a] transition text-center"
            >
              Filtrar
            </button>
            {(q || categorySlug !== "all" || tier || sort !== "recent") && (
              <Link href="/catalog" className="text-xs text-zinc-400 hover:text-white underline shrink-0 px-1">
                Limpar
              </Link>
            )}
          </div>
        </form>
      </div>

      {/* Menu Expansível de Categorias (abre ao clicar) */}
      <div className="mb-6 sm:mb-8">
        <CategoriesMenu categories={categories} />
      </div>

      {videos.length === 0 ? (
        <div className="rounded-xl border border-[#222222] bg-[#111111] p-12 text-center text-sm text-zinc-400">
          Nenhum vídeo encontrado com os filtros selecionados.
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2.5 sm:gap-4 md:gap-5">
          {videos.map((v) => (
            <VideoCard key={v.id} video={v} />
          ))}
        </div>
      )}
    </div>
  );
}
