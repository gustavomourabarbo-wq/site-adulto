import Link from "next/link";
import { Lock, Play, ShieldCheck, Sparkles, Tv, Flame } from "lucide-react";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/session";
import { VideoCard } from "@/components/VideoCard";
import { PricingSection } from "@/components/PricingSection";
import { CategoriesMenu } from "@/components/CategoriesMenu";
import { PromoHeroBillboard } from "@/components/PromoHeroBillboard";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  let user = null;
  let categories: Awaited<ReturnType<typeof prisma.category.findMany>> = [];
  let featuredVideos: Awaited<
    ReturnType<typeof prisma.video.findMany<{ include: { category: true } }>>
  > = [];
  let recentVideos: Awaited<
    ReturnType<typeof prisma.video.findMany<{ include: { category: true } }>>
  > = [];
  let plans: Awaited<ReturnType<typeof prisma.plan.findMany>> = [];
  let dbError: string | null = null;

  try {
    [user, categories, featuredVideos, recentVideos, plans] = await Promise.all([
      getCurrentUser(),
      prisma.category.findMany({ orderBy: { sortOrder: "asc" } }),
      prisma.video.findMany({
        where: { status: "PUBLISHED", isFeatured: true, storageProvider: "embed" },
        include: { category: true },
        orderBy: { publishedAt: "desc" },
        take: 12,
      }),
      prisma.video.findMany({
        where: { status: "PUBLISHED", storageProvider: "embed" },
        include: { category: true },
        orderBy: { publishedAt: "desc" },
        take: 12,
      }),
      prisma.plan.findMany({
        where: { isActive: true },
        orderBy: { sortOrder: "asc" },
      }),
    ]);

    // Fallback garantido: caso haja poucos vídeos explicitamente marcados como destaque,
    // preenche com os vídeos mais recentes com streaming oficial funcional
    if (featuredVideos.length < 4) {
      const fallbackVideos = await prisma.video.findMany({
        where: {
          status: "PUBLISHED",
          storageProvider: "embed",
          id: { notIn: featuredVideos.map((v) => v.id) },
        },
        include: { category: true },
        orderBy: { publishedAt: "desc" },
        take: 12 - featuredVideos.length,
      });
      featuredVideos = [...featuredVideos, ...fallbackVideos];
    }
  } catch (err) {
    dbError =
      err instanceof Error
        ? err.message
        : "Banco de dados D1 não inicializado ou binding DB ausente.";
  }

  return (
    <div className="min-h-screen bg-[#000000] text-white">
      {dbError && (
        <div className="border-b border-amber-500/40 bg-amber-950/50 px-4 py-3 text-center text-xs text-amber-200">
          <strong>Configuração pendente do Banco D1:</strong> vincule o D1 com nome{" "}
          <code>DB</code> em <em>Settings &gt; Bindings</em> e execute{" "}
          <code>sql/002_init_d1.sql</code> no Console D1. ({dbError})
        </div>
      )}

      {/* 1. Billboard Promocional + Barra de Tags Quentes (Design Idêntico à Imagem) */}
      <PromoHeroBillboard />

      {/* 2. Menu Interativo de Categorias (Aparece ao Clicar) */}
      <CategoriesMenu categories={categories} />

      {/* 3. Vídeos em Destaque (Estilo Pornhub) */}
      <section className="mx-auto max-w-7xl px-4 pt-10 sm:px-6">
        <div className="mb-4 flex items-center justify-between border-b border-[#222222] pb-3">
          <div className="flex items-center gap-2">
            <Flame className="h-5 w-5 text-[#ff9000] fill-[#ff9000]" />
            <h2 className="font-sans text-lg sm:text-xl font-black uppercase tracking-wider text-white">
              Vídeos em Destaque &amp; Recomendados
            </h2>
          </div>
          <Link
            href="/catalog?sort=popular"
            className="text-xs font-bold text-[#ff9000] hover:underline uppercase tracking-wide"
          >
            Ver Mais Vídeos Quentes →
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-x-4 gap-y-6 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          {featuredVideos.map((v) => (
            <VideoCard key={v.id} video={v} />
          ))}
        </div>
      </section>

      {/* 4. Vídeos Recentes / Lançamentos */}
      <section className="mx-auto max-w-7xl px-4 pt-12 sm:px-6">
        <div className="mb-4 flex items-center justify-between border-b border-[#222222] pb-3">
          <h2 className="font-sans text-lg sm:text-xl font-black uppercase tracking-wider text-white">
            Lançamentos Recentes no Noirvé
          </h2>
          <Link
            href="/catalog"
            className="text-xs font-bold text-[#ff9000] hover:underline uppercase tracking-wide"
          >
            Ver Catálogo Geral →
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-x-4 gap-y-6 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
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
