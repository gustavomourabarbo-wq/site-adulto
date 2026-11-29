import Link from "next/link";
import { Folder, Flame, Sparkles, Search, Video } from "lucide-react";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function CategoriesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; letter?: string }>;
}) {
  const sp = await searchParams;
  const q = sp.q?.trim().toLowerCase() || "";
  const selectedLetter = sp.letter?.toUpperCase() || "";

  let categories = await prisma.category.findMany({
    orderBy: { name: "asc" },
    include: {
      _count: {
        select: { videos: { where: { status: "PUBLISHED" } } },
      },
    },
  });

  if (q) {
    categories = categories.filter(
      (c) => c.name.toLowerCase().includes(q) || c.slug.toLowerCase().includes(q)
    );
  } else if (selectedLetter && selectedLetter !== "ALL") {
    categories = categories.filter((c) =>
      c.name.trim().toUpperCase().startsWith(selectedLetter)
    );
  }

  // Alfabeto para navegação rápida
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");

  // Categorias em Destaque
  const hotCategorySlugs = [
    "amateur",
    "amador",
    "couples",
    "casais",
    "teen",
    "novinhas",
    "blonde",
    "loiras",
    "brunette",
    "morenas",
    "milf",
    "anal",
    "massage",
    "massagem",
    "pov",
    "creampie",
    "blowjob",
    "big-ass",
    "big-tits",
    "latina",
  ];
  const hotCategories = categories.filter((c) =>
    hotCategorySlugs.includes(c.slug.toLowerCase())
  );

  return (
    <div className="mx-auto max-w-7xl px-3 sm:px-6 py-8 sm:py-12 bg-black text-white min-h-screen">
      {/* 1. Header */}
      <div className="border-b border-[#222222] pb-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-[#ff9000]/30 bg-[#ff9000]/10 px-3 py-1 text-xs font-bold text-[#ff9000] uppercase">
              <Folder className="h-3.5 w-3.5" />
              Diretório Oficial
            </div>
            <h1 className="mt-2 font-sans text-2xl sm:text-3xl font-black uppercase tracking-wider text-white">
              Todas as Categorias ({categories.length})
            </h1>
            <p className="mt-1 text-xs sm:text-sm text-zinc-400">
              Explore o acervo completo de produções adultas categorizadas e certificadas.
            </p>
          </div>

          {/* Busca de Categoria */}
          <form method="GET" className="relative w-full sm:w-72">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-zinc-400" />
            <input
              type="text"
              name="q"
              defaultValue={q}
              placeholder="Filtrar categorias..."
              className="w-full rounded-full border border-[#2b2b2b] bg-[#1a1a1a] py-2 pr-4 pl-9 text-xs text-white placeholder-zinc-500 outline-none focus:border-[#ff9000]"
            />
          </form>
        </div>

        {/* 2. Filtro A-Z */}
        <div className="mt-6 flex flex-wrap items-center gap-1.5 overflow-x-auto scrollbar-none py-1 text-xs font-bold">
          <Link
            href="/categories"
            className={`rounded px-2.5 py-1 transition ${
              !selectedLetter || selectedLetter === "ALL"
                ? "bg-[#ff9000] text-black"
                : "bg-[#161616] text-zinc-400 hover:bg-[#252525] hover:text-white"
            }`}
          >
            TODAS
          </Link>
          {alphabet.map((letter) => (
            <Link
              key={letter}
              href={`/categories?letter=${letter}`}
              className={`rounded px-2.5 py-1 transition ${
                selectedLetter === letter
                  ? "bg-[#ff9000] text-black"
                  : "bg-[#161616] text-zinc-400 hover:bg-[#252525] hover:text-white"
              }`}
            >
              {letter}
            </Link>
          ))}
        </div>
      </div>

      {/* 3. Seção Em Alta (se não houver busca ativa) */}
      {!q && !selectedLetter && hotCategories.length > 0 && (
        <div className="mt-8">
          <div className="mb-4 flex items-center gap-2">
            <Flame className="h-5 w-5 text-[#ff9000] fill-[#ff9000]" />
            <h2 className="font-sans text-lg font-black uppercase tracking-wider text-white">
              Mais Populares no Brasil
            </h2>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2.5 sm:gap-3">
            {hotCategories.map((cat) => (
              <Link
                key={cat.id}
                href={`/catalog?category=${cat.slug}`}
                className="group flex flex-col justify-between rounded-xl border border-[#ff9000]/30 bg-gradient-to-b from-[#221605] to-[#121212] p-3.5 transition hover:border-[#ff9000] hover:scale-[1.02] shadow-lg"
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-sm text-white group-hover:text-[#ff9000] transition">
                    {cat.name}
                  </span>
                  <Flame className="h-3.5 w-3.5 text-[#ff9000]" />
                </div>
                <div className="mt-3 flex items-center gap-1 text-[11px] text-zinc-400 font-semibold">
                  <Video className="h-3 w-3" />
                  <span>{cat._count.videos} vídeos</span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* 4. Grade Completa com Todas as 266 Categorias */}
      <div className="mt-10">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[#ff9000]" />
            <h2 className="font-sans text-base sm:text-lg font-black uppercase tracking-wider text-white">
              Lista Completa de Categorias ({categories.length})
            </h2>
          </div>
          {(q || selectedLetter) && (
            <Link
              href="/categories"
              className="text-xs text-zinc-400 hover:text-white underline"
            >
              Limpar Filtro
            </Link>
          )}
        </div>

        {categories.length === 0 ? (
          <div className="rounded-xl border border-[#222222] bg-[#111111] p-12 text-center text-sm text-zinc-400">
            Nenhuma categoria encontrada para o filtro selecionado.
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2 sm:gap-2.5">
            {categories.map((cat) => (
              <Link
                key={cat.id}
                href={`/catalog?category=${cat.slug}`}
                className="flex items-center justify-between rounded-lg border border-[#222222] bg-[#141416] p-2.5 sm:p-3 text-xs font-semibold text-zinc-200 transition hover:border-[#ff9000] hover:bg-[#1f1f22] hover:text-[#ff9000]"
              >
                <span className="truncate">{cat.name}</span>
                <span className="shrink-0 text-[10px] text-zinc-500 font-bold ml-1.5">
                  {cat._count.videos}
                </span>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
