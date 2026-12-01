"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { ChevronDown, Folder, Search, Sparkles, X, Flame } from "lucide-react";

interface CategoryItem {
  id: string;
  name: string;
  slug: string;
}

export function CategoriesMenu({ categories }: { categories: CategoryItem[] }) {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState("");

  const filtered = useMemo(() => {
    if (!search.trim()) return categories;
    const term = search.toLowerCase();
    return categories.filter(
      (c) => c.name.toLowerCase().includes(term) || c.slug.toLowerCase().includes(term)
    );
  }, [categories, search]);

  const topCategories = useMemo(() => {
    const popularSlugs = [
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
      "interracial",
    ];
    const found = categories.filter((c) =>
      popularSlugs.includes(c.slug.toLowerCase())
    );
    return found.length > 0 ? found : categories.slice(0, 12);
  }, [categories]);

  return (
    <section className="relative mx-auto max-w-7xl px-3 sm:px-6 pt-6 sm:pt-10 z-20">
      {/* Barra de Controle de Categorias */}
      <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-3 rounded-xl sm:rounded-2xl border border-white/10 bg-[#0d0d12]/90 p-2.5 sm:p-3.5 backdrop-blur-md">
        <div className="flex flex-wrap items-center gap-2">
          {/* Botão que Abre e Fecha o Menu */}
          <button
            onClick={() => setIsOpen(!isOpen)}
            className="cursor-pointer inline-flex items-center gap-1.5 sm:gap-2 rounded-md bg-[#ff9000] px-3 sm:px-4 py-1.5 sm:py-2 text-[11px] sm:text-xs font-bold text-black shadow-md transition hover:bg-[#ffa31a] active:scale-95 uppercase tracking-wide"
          >
            <Folder className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <span>{isOpen ? "Ocultar Categorias" : `Ver Categorias (${categories.length})`}</span>
            <ChevronDown
              className={`h-3 w-3 sm:h-3.5 sm:w-3.5 transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`}
            />
          </button>

          {/* Atalhos Rápidos para as Mais Populares */}
          <div className="hidden sm:flex items-center gap-1.5">
            {topCategories.slice(0, 6).map((cat) => (
              <Link
                key={cat.id}
                href={`/catalog?category=${cat.slug}`}
                prefetch={false}
                className="rounded-md border border-[#2a2a2a] bg-[#1a1a1a] px-3 py-1.5 text-xs font-semibold text-zinc-300 transition hover:border-[#ff9000] hover:text-[#ff9000]"
              >
                {cat.name}
              </Link>
            ))}
          </div>
        </div>

        <Link
          href="/categories"
          prefetch={false}
          className="text-[11px] sm:text-xs font-bold text-[#ff9000] hover:underline transition uppercase tracking-wider"
        >
          Diretório Completo A-Z →
        </Link>
      </div>

      {/* Menu Aberto onde as Categorias APARECEM IMEDIATAMENTE */}
      {isOpen && (
        <div className="mt-2 rounded-xl border border-[#2e2e2e] bg-[#121212] p-4 sm:p-6 shadow-2xl backdrop-blur-xl animate-in fade-in slide-in-from-top-2 duration-150">
          {/* Topo do Menu: Título, Filtro Opcional e Botão Fechar */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-[#252525] pb-4">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[#ff9000]" />
              <h3 className="font-sans text-sm sm:text-base font-bold text-white uppercase tracking-wide">
                Categorias Oficiais Disponíveis
              </h3>
              <span className="rounded bg-[#ff9000]/20 px-2 py-0.5 text-xs font-black text-[#ff9000]">
                {filtered.length}
              </span>
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              {/* Campo de Busca Opcional SEM autoFocus para não abrir teclado no celular */}
              <div className="relative flex-1 sm:w-64">
                <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-zinc-400" />
                <input
                  type="text"
                  placeholder="Filtrar por nome..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full rounded-full border border-[#333333] bg-[#1c1c1c] py-1.5 sm:py-2 pr-3 pl-8 text-xs text-white placeholder-zinc-500 outline-none focus:border-[#ff9000]"
                />
              </div>

              <button
                onClick={() => setIsOpen(false)}
                className="cursor-pointer rounded border border-[#333333] p-1.5 text-zinc-400 hover:bg-[#222222] hover:text-white transition"
                title="Fechar Menu"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* 1. Categorias em Alta / Mais Procuradas (visíveis no topo) */}
          {!search && (
            <div className="mt-4 pb-4 border-b border-[#222222]">
              <div className="flex items-center gap-1.5 mb-2.5 text-xs font-bold uppercase tracking-wider text-zinc-300">
                <Flame className="h-3.5 w-3.5 text-[#ff9000]" />
                <span>Mais Populares</span>
              </div>
              <div className="flex flex-wrap gap-1.5 sm:gap-2">
                {topCategories.map((cat) => (
                  <Link
                    key={cat.id}
                    href={`/catalog?category=${cat.slug}`}
                    prefetch={false}
                    onClick={() => setIsOpen(false)}
                    className="rounded-lg border border-[#ff9000]/40 bg-[#ff9000]/10 px-3 py-1.5 text-xs font-bold text-[#ff9000] hover:bg-[#ff9000] hover:text-black transition"
                  >
                    🔥 {cat.name}
                  </Link>
                ))}
              </div>
            </div>
          )}

          {/* 2. Grade com Todas as Categorias */}
          <div className="mt-4 max-h-96 overflow-y-auto pr-1 sm:pr-2 custom-scrollbar">
            {filtered.length === 0 ? (
              <p className="py-8 text-center text-xs text-zinc-500">
                Nenhuma categoria encontrada para &ldquo;{search}&rdquo;.
              </p>
            ) : (
              <div className="grid grid-cols-2 gap-1.5 sm:gap-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
                {filtered.map((cat) => (
                  <Link
                    key={cat.id}
                    href={`/catalog?category=${cat.slug}`}
                    prefetch={false}
                    onClick={() => setIsOpen(false)}
                    className="flex items-center justify-between rounded-md border border-[#222222] bg-[#181818] px-2.5 py-2 text-[11px] sm:text-xs font-semibold text-zinc-300 transition hover:border-[#ff9000] hover:bg-[#242424] hover:text-[#ff9000]"
                  >
                    <span className="truncate">{cat.name}</span>
                  </Link>
                ))}
              </div>
            )}
          </div>

          {/* Rodapé com atalho para o Diretório A-Z */}
          <div className="mt-4 flex flex-col sm:flex-row items-start sm:items-center justify-between border-t border-[#252525] pt-3 text-[11px] text-zinc-400 gap-2 sm:gap-0">
            <span>Clique em qualquer categoria para abrir os vídeos correspondentes.</span>
            <Link
              href="/categories"
              onClick={() => setIsOpen(false)}
              className="font-bold text-[#ff9000] hover:underline uppercase tracking-wide"
            >
              Abrir Página Completa de Categorias A-Z →
            </Link>
          </div>
        </div>
      )}
    </section>
  );
}
