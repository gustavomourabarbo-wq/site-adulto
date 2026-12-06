"use client";

import Link from "next/link";
import { ChevronRight, Flame } from "lucide-react";

const HOT_TAGS = [
  { name: "amador", slug: "amateur" },
  { name: "casais", slug: "couples" },
  { name: "novinhas", slug: "teen" },
  { name: "loiras", slug: "blonde" },
  { name: "morenas", slug: "brunette" },
  { name: "milf", slug: "milf" },
  { name: "anal", slug: "anal" },
  { name: "massagem", slug: "massage" },
  { name: "pov", slug: "pov" },
  { name: "creampie", slug: "creampie" },
  { name: "blowjob", slug: "blowjob" },
  { name: "big ass", slug: "big-ass" },
  { name: "se masturbando", slug: "solo-and-masturbation" },
  { name: "sexo gostoso", slug: "originals" },
];

export function PromoHeroBillboard() {
  return (
    <div className="w-full">
      {/* 1. Large Billboard Banner (Value-First Hero) */}
      <div className="relative overflow-hidden bg-gradient-to-r from-[#d95200] via-[#f77717] to-[#d95200] border-b border-[#ff9000]/30 shadow-2xl">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between px-3 py-6 sm:px-6 sm:py-9 md:flex-row relative z-10 gap-5">
          <div className="flex flex-col items-center md:items-start text-center md:text-left">
            <span className="inline-block rounded bg-black/90 px-2.5 py-0.5 text-[10px] sm:text-[11px] font-black uppercase tracking-widest text-[#ff9000] border border-[#ff9000]/40">
              +4.440 PRODUÇÕES COMPLETAS • ZERO ANÚNCIOS • FATURA DISCRETA
            </span>
            <div className="mt-2 flex flex-wrap items-center justify-center md:justify-start gap-2 sm:gap-3">
              <span className="font-serif text-xl sm:text-3xl md:text-4xl font-black tracking-tight text-white drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)]">
                NOIRVÉ VIP
              </span>
              <span className="font-sans text-2xl sm:text-4xl md:text-5xl font-black uppercase tracking-tight text-white drop-shadow-[0_4px_8px_rgba(0,0,0,0.9)]">
                ACESSO SEM CORTES 4K
              </span>
            </div>
            <p className="mt-1.5 text-xs sm:text-sm font-semibold text-black/90 max-w-xl">
              Cenas completas sem pop-ups, liberação na hora via Pix (a partir de R$ 0,99/dia) e nome neutro na fatura.
            </p>
            <div className="mt-2.5 flex flex-wrap items-center justify-center md:justify-start gap-2 text-[11px] font-bold text-white">
              <span className="rounded-md bg-black/75 px-2.5 py-1">🎬 +3.460 Vídeos Exclusivos</span>
              <span className="rounded-md bg-black/75 px-2.5 py-1">⚡ Pix Liberado em 10s</span>
              <span className="rounded-md bg-black/75 px-2.5 py-1">🔒 100% Sigilo Bancário</span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row md:flex-col shrink-0 items-center gap-2.5">
            <Link
              href="/#planos"
              className="inline-flex items-center gap-1.5 sm:gap-2 rounded-lg bg-[#ffe600] px-6 py-3 sm:px-8 sm:py-3.5 text-xs sm:text-sm font-black uppercase tracking-wider text-black shadow-2xl transition hover:bg-[#fff04d] hover:scale-105 active:scale-95 drop-shadow-[0_4px_6px_rgba(0,0,0,0.4)]"
            >
              <span>LIBERAR ACESSO • R$ 29,90</span>
              <ChevronRight className="h-4 w-4 sm:h-5 sm:w-5 stroke-[3]" />
            </Link>
            <Link
              href="/#previas"
              className="text-[11px] font-bold uppercase tracking-wide text-black/90 underline hover:text-black"
            >
              Ou testar prévias grátis abaixo ↓
            </Link>
          </div>
        </div>

        {/* Decorative corner light accents */}
        <div className="absolute top-0 right-0 h-full w-1/3 bg-gradient-to-l from-white/10 to-transparent pointer-events-none" />
        <div className="absolute bottom-0 left-0 h-full w-1/4 bg-gradient-to-r from-black/20 to-transparent pointer-events-none" />
      </div>

      {/* 2. Hot Categories / Tags Bar (exact visual styling from screenshot) */}
      <div className="border-b border-[#222222] bg-[#121212] px-3 sm:px-4 py-2 sm:py-3">
        <div className="mx-auto flex max-w-7xl items-center gap-2 sm:gap-3 overflow-hidden">
          <div className="flex shrink-0 items-center gap-1 text-[11px] sm:text-xs font-bold text-white uppercase tracking-wider">
            <Flame className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-[#ff9000] fill-[#ff9000]" />
            <span className="hidden xs:inline">Vídeos Quentes 🇧🇷</span>
            <span className="xs:hidden">Em Alta</span>
          </div>

          <div className="flex flex-1 items-center gap-1.5 sm:gap-2 overflow-x-auto scrollbar-none py-0.5">
            {HOT_TAGS.map((tag) => (
              <Link
                key={tag.name}
                href={`/catalog?category=${tag.slug}`}
                prefetch={false}
                className="shrink-0 rounded-full border border-[#2e2e2e] bg-[#1f1f1f] px-2.5 py-1 sm:px-3.5 sm:py-1 text-[11px] sm:text-xs font-medium text-zinc-300 transition hover:border-[#ff9000] hover:bg-[#282828] hover:text-[#ff9000]"
              >
                {tag.name}
              </Link>
            ))}
          </div>

          <Link
            href="/catalog"
            prefetch={false}
            className="shrink-0 rounded-full bg-[#242424] p-1 sm:p-1.5 text-zinc-400 hover:bg-[#333333] hover:text-white transition"
            title="Ver todos"
          >
            <ChevronRight className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}
