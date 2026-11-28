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
    <section className="relative mx-auto max-w-7xl px-4 pt-10 sm:px-6 z-20">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#0d0d12]/90 p-3.5 backdrop-blur-md">
        {/* Botão de Menu de Categorias */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setIsOpen(!isOpen)}
            className="cursor-pointer inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-rose-600 to-purple-700 px-4 py-2.5 text-xs font-bold text-white shadow-lg shadow-rose-950/40 transition hover:brightness-110 active:scale-95"
          >
            <Folder className="h-4 w-4" />
            <span>Explorar Categorias ({categories.length})</span>
            <ChevronDown
              className={`h-3.5 w-3.5 transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`}
            />
          </button>

          {/* Atalhos rápidos para as principais sem poluir a tela */}
          <div className="hidden sm:flex items-center gap-1.5">
            {topCategories.map((cat) => (
              <Link
                key={cat.id}
                href={`/catalog?category=${cat.slug}`}
                className="rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium text-zinc-300 transition hover:border-white/25 hover:text-white"
              >
                {cat.name}
              </Link>
            ))}
          </div>
        </div>

        <Link
          href="/catalog"
          className="text-xs font-semibold text-rose-400 hover:text-rose-300 transition"
        >
          Catálogo Completo →
        </Link>
      </div>

      {/* Menu Aberto onde clica e aparece */}
      {isOpen && (
        <div className="mt-3 rounded-2xl border border-white/15 bg-[#0e0e14]/98 p-5 shadow-2xl backdrop-blur-xl animate-in fade-in slide-in-from-top-2 duration-200">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 border-b border-white/10 pb-4">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-rose-400" />
              <h3 className="font-serif text-lg font-bold text-white">
                Todas as Categorias Oficiais
              </h3>
              <span className="rounded-full bg-rose-600/20 px-2.5 py-0.5 text-xs font-bold text-rose-300">
                {filtered.length}
              </span>
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              <div className="relative flex-1 sm:w-64">
                <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-zinc-400" />
                <input
                  type="text"
                  placeholder="Filtrar categoria..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-black/60 py-2 pr-3 pl-8 text-xs text-white placeholder-zinc-500 outline-none focus:border-rose-500"
                  autoFocus
                />
              </div>

              <button
                onClick={() => setIsOpen(false)}
                className="cursor-pointer rounded-lg border border-white/10 p-2 text-zinc-400 hover:bg-white/10 hover:text-white transition"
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
                    className="flex items-center justify-between rounded-xl border border-white/5 bg-[#14141c] px-3 py-2.5 text-xs text-zinc-300 transition hover:border-rose-500/50 hover:bg-rose-950/30 hover:text-white"
                  >
                    <span className="truncate">{cat.name}</span>
                  </Link>
                ))}
              </div>
            )}
          </div>

          <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3 text-[11px] text-zinc-500">
            <span>Clique em qualquer categoria para abrir os vídeos correspondentes.</span>
            <Link
              href="/catalog"
              onClick={() => setIsOpen(false)}
              className="font-semibold text-rose-400 hover:text-rose-300"
            >
              Abrir catálogo com filtros avançados →
            </Link>
          </div>
        </div>
      )}
    </section>
  );
}
