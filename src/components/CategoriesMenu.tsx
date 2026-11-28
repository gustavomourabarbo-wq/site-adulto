"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { ChevronDown, Folder, Search, Sparkles, X } from "lucide-react";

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

  const topCategories = useMemo(() => categories.slice(0, 6), [categories]);

  return (
    <section className="relative mx-auto max-w-7xl px-3 sm:px-6 pt-6 sm:pt-10 z-20">
      <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-3 rounded-xl sm:rounded-2xl border border-white/10 bg-[#0d0d12]/90 p-2.5 sm:p-3.5 backdrop-blur-md">
        {/* Botão de Menu de Categorias */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setIsOpen(!isOpen)}
            className="cursor-pointer inline-flex items-center gap-1.5 sm:gap-2 rounded-md bg-[#ff9000] px-3 sm:px-4 py-1.5 sm:py-2 text-[11px] sm:text-xs font-bold text-black shadow-md transition hover:bg-[#ffa31a] active:scale-95 uppercase tracking-wide"
          >
            <Folder className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <span>Categorias ({categories.length})</span>
            <ChevronDown
              className={`h-3 w-3 sm:h-3.5 sm:w-3.5 transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`}
            />
          </button>

          {/* Atalhos rápidos para as principais sem poluir a tela */}
          <div className="hidden sm:flex items-center gap-1.5">
            {topCategories.map((cat) => (
              <Link
                key={cat.id}
                href={`/catalog?category=${cat.slug}`}
                className="rounded-md border border-[#2a2a2a] bg-[#1a1a1a] px-3 py-1.5 text-xs font-semibold text-zinc-300 transition hover:border-[#ff9000] hover:text-[#ff9000]"
              >
                {cat.name}
              </Link>
            ))}
          </div>
        </div>

        <Link
          href="/catalog"
          className="text-[11px] sm:text-xs font-bold text-[#ff9000] hover:underline transition uppercase tracking-wider"
        >
          Ver Todas →
        </Link>
      </div>

      {/* Menu Aberto onde clica e aparece */}
      {isOpen && (
        <div className="mt-2 rounded-xl border border-[#2e2e2e] bg-[#121212] p-5 shadow-2xl backdrop-blur-xl animate-in fade-in slide-in-from-top-2 duration-150">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 border-b border-[#252525] pb-4">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[#ff9000]" />
              <h3 className="font-sans text-base font-bold text-white uppercase tracking-wide">
                Categorias Oficiais
              </h3>
              <span className="rounded bg-[#ff9000]/20 px-2 py-0.5 text-xs font-black text-[#ff9000]">
                {filtered.length}
              </span>
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              <div className="relative flex-1 sm:w-64">
                <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-zinc-400" />
                <input
                  type="text"
                  placeholder="Buscar categoria..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full rounded-full border border-[#333333] bg-[#1c1c1c] py-2 pr-3 pl-8 text-xs text-white placeholder-zinc-500 outline-none focus:border-[#ff9000]"
                  autoFocus
                />
              </div>

              <button
                onClick={() => setIsOpen(false)}
                className="cursor-pointer rounded border border-[#333333] p-1.5 text-zinc-400 hover:bg-[#222222] hover:text-white transition"
                title="Fechar"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Grid de Categorias com Rolagem Suave */}
          <div className="mt-4 max-h-96 overflow-y-auto pr-2 custom-scrollbar">
            {filtered.length === 0 ? (
              <p className="py-8 text-center text-xs text-zinc-500">
                Nenhuma categoria encontrada para &ldquo;{search}&rdquo;.
              </p>
            ) : (
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
                {filtered.map((cat) => (
                  <Link
                    key={cat.id}
                    href={`/catalog?category=${cat.slug}`}
                    onClick={() => setIsOpen(false)}
                    className="flex items-center justify-between rounded-md border border-[#222222] bg-[#181818] px-3 py-2 text-xs font-semibold text-zinc-300 transition hover:border-[#ff9000] hover:bg-[#242424] hover:text-[#ff9000]"
                  >
                    <span className="truncate">{cat.name}</span>
                  </Link>
                ))}
              </div>
            )}
          </div>

          <div className="mt-4 flex items-center justify-between border-t border-[#252525] pt-3 text-[11px] text-zinc-400">
            <span>Selecione uma categoria para filtrar vídeos.</span>
            <Link
              href="/catalog"
              onClick={() => setIsOpen(false)}
              className="font-bold text-[#ff9000] hover:underline"
            >
              Abrir catálogo completo →
            </Link>
          </div>
        </div>
      )}
    </section>
  );
}
