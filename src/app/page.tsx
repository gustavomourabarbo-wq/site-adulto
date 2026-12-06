import Link from "next/link";
import { Flame } from "lucide-react";
import { getCurrentUser } from "@/lib/auth/session";
import { VideoCard } from "@/components/VideoCard";
import { PricingSection } from "@/components/PricingSection";
import { CategoriesMenu } from "@/components/CategoriesMenu";
import { PromoHeroBillboard } from "@/components/PromoHeroBillboard";
import {
  getResilientCategories,
  getResilientPlans,
  getResilientVideos,
} from "@/lib/cached-data";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [user, categories, freePreviewVideos, allHomeVideos, plans] = await Promise.all([
    getCurrentUser(),
    getResilientCategories(),
    getResilientVideos({ tier: "FREE", sort: "popular", take: 4 }),
    getResilientVideos({ take: 24 }),
    getResilientPlans(),
  ]);

  const featuredVideos = allHomeVideos.slice(0, 12);
  const recentVideos =
    allHomeVideos.length > 12 ? allHomeVideos.slice(12, 24) : allHomeVideos.slice(0, 12);

  return (
    <div className="min-h-screen bg-[#000000] text-white">

      {/* 1. Billboard Promocional + Barra de Tags Quentes (Design Idêntico à Imagem) */}
      <PromoHeroBillboard />

      {/* 2. Menu Interativo de Categorias (Aparece ao Clicar) */}
      <CategoriesMenu categories={categories} />

      {/* 2.5 Prévias Grátis Liberadas Imediatamente (Sem Cadastro) */}
      {freePreviewVideos.length > 0 && (
        <section className="mx-auto max-w-7xl px-3 sm:px-6 pt-5 sm:pt-8">
          <div className="mb-3 sm:mb-4 flex items-center justify-between border-b border-[#222222] pb-2.5">
            <div className="flex items-center gap-2">
              <span className="rounded bg-[#e60000] px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-white">
                GRÁTIS AGORA
              </span>
              <h2 className="font-sans text-sm sm:text-lg font-black uppercase tracking-wider text-white">
                Assista Sem Cadastro
              </h2>
            </div>
            <Link
              href="/catalog?tier=FREE"
              prefetch={false}
              className="text-[11px] sm:text-xs font-bold text-[#ff9000] hover:underline uppercase tracking-wide shrink-0"
            >
              Mais Grátis →
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-2 md:grid-cols-4 sm:gap-4 md:gap-5">
            {freePreviewVideos.map((v) => (
              <VideoCard key={v.id} video={v} />
            ))}
          </div>
        </section>
      )}

      {/* 3. Vídeos em Destaque (Estilo Pornhub) */}
      <section className="mx-auto max-w-7xl px-3 sm:px-6 pt-6 sm:pt-10">
        <div className="mb-3 sm:mb-4 flex items-center justify-between border-b border-[#222222] pb-2.5 sm:pb-3">
          <div className="flex items-center gap-1.5 sm:gap-2">
            <Flame className="h-4 w-4 sm:h-5 sm:w-5 text-[#ff9000] fill-[#ff9000]" />
            <h2 className="font-sans text-sm sm:text-lg md:text-xl font-black uppercase tracking-wider text-white">
              Vídeos em Destaque
            </h2>
          </div>
          <Link
            href="/catalog?sort=popular"
            prefetch={false}
            className="text-[11px] sm:text-xs font-bold text-[#ff9000] hover:underline uppercase tracking-wide shrink-0"
          >
            Ver Mais →
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 sm:gap-4 md:gap-5">
          {featuredVideos.map((v) => (
            <VideoCard key={v.id} video={v} />
          ))}
        </div>
      </section>

      {/* 4. Vídeos Recentes / Lançamentos */}
      <section className="mx-auto max-w-7xl px-3 sm:px-6 pt-8 sm:pt-12">
        <div className="mb-3 sm:mb-4 flex items-center justify-between border-b border-[#222222] pb-2.5 sm:pb-3">
          <h2 className="font-sans text-sm sm:text-lg md:text-xl font-black uppercase tracking-wider text-white">
            Lançamentos Recentes
          </h2>
          <Link
            href="/catalog"
            prefetch={false}
            className="text-[11px] sm:text-xs font-bold text-[#ff9000] hover:underline uppercase tracking-wide shrink-0"
          >
            Catálogo Geral →
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 sm:gap-4 md:gap-5">
          {recentVideos.map((v) => (
            <VideoCard key={v.id} video={v} />
          ))}
        </div>
      </section>

      {/* 5. Seção de Planos VIP */}
      <div className="mt-14 border-t border-[#1f1f1f] bg-[#0a0a0a] pt-10">
        <PricingSection plans={plans} isAuthenticated={Boolean(user)} />
      </div>
    </div>
  );
}
