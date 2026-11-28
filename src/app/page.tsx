import Link from "next/link";
import { Lock, Play, ShieldCheck, Sparkles, Tv } from "lucide-react";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/session";
import { VideoCard } from "@/components/VideoCard";
import { PricingSection } from "@/components/PricingSection";
import { CategoriesMenu } from "@/components/CategoriesMenu";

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
        take: 8,
      }),
      prisma.video.findMany({
        where: { status: "PUBLISHED", storageProvider: "embed" },
        include: { category: true },
        orderBy: { publishedAt: "desc" },
        take: 8,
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
        take: 8 - featuredVideos.length,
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
    <div>
      {dbError && (
        <div className="border-b border-amber-500/40 bg-amber-950/50 px-4 py-3 text-center text-xs text-amber-200">
          <strong>Configuração pendente do Banco D1:</strong> vincule o D1 com nome{" "}
          <code>DB</code> em <em>Settings &gt; Bindings</em> e execute{" "}
          <code>sql/002_init_d1.sql</code> no Console D1. ({dbError})
        </div>
      )}
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-white/10">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:py-28">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-rose-500/30 bg-rose-950/40 px-3.5 py-1 text-xs font-semibold tracking-widest text-rose-300 uppercase">
              <Sparkles className="h-3.5 w-3.5" />
              Global 4K Streaming • 18+
            </span>
            <h1 className="mt-6 font-serif text-4xl leading-tight font-semibold text-white sm:text-6xl">
              Intimate cinema with editorial aesthetics and total privacy.
            </h1>
            <p className="mt-5 text-base leading-relaxed text-zinc-400 sm:text-lg">
              Curated catalog of original and licensed 4K productions, protected HLS
              streaming via signed temporary URLs, and discreet international billing.
            </p>
            <div className="mt-8 flex flex-wrap gap-4">
              <Link
                href="/catalog"
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-rose-600 to-purple-700 px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-rose-950/50 transition hover:brightness-110"
              >
                <Play className="h-4 w-4 fill-current" />
                Explore Catalog
              </Link>
              <Link
                href="/#planos"
                className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-6 py-3.5 text-sm font-semibold text-zinc-200 transition hover:bg-white/10"
              >
                View Plans from US$ 9.90/mo
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Categories Menu (onde clica e abre) */}
      <CategoriesMenu categories={categories} />

      {/* Featured Videos */}
      <section className="mx-auto max-w-7xl px-4 pt-12 sm:px-6">
        <div className="mb-6 flex items-center justify-between">
          <h2 className="font-serif text-2xl font-semibold text-white">
            Featured Releases
          </h2>
          <Link href="/catalog?sort=popular" className="text-xs font-semibold text-rose-400 hover:text-rose-300">
            Most popular →
          </Link>
        </div>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {featuredVideos.map((v) => (
            <VideoCard key={v.id} video={v} />
          ))}
        </div>
      </section>

      {/* Recently Published */}
      <section className="mx-auto max-w-7xl px-4 pt-16 sm:px-6">
        <div className="mb-6 flex items-center justify-between">
          <h2 className="font-serif text-2xl font-semibold text-white">
            Recently Published
          </h2>
          <Link href="/catalog" className="text-xs font-semibold text-rose-400 hover:text-rose-300">
            Full catalog →
          </Link>
        </div>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {recentVideos.map((v) => (
            <VideoCard key={v.id} video={v} />
          ))}
        </div>
      </section>

      {/* Benefits */}
      <section className="mx-auto mt-16 max-w-7xl px-4 sm:px-6">
        <div className="grid gap-6 rounded-2xl border border-white/10 bg-[#0e0e14] p-8 md:grid-cols-3">
          <div className="flex gap-4">
            <Tv className="h-8 w-8 shrink-0 text-rose-500" />
            <div>
              <h3 className="text-sm font-semibold text-white">4K HLS Streaming</h3>
              <p className="mt-1 text-xs leading-relaxed text-zinc-400">
                Smooth adaptive delivery with per-session signed temporary URLs.
              </p>
            </div>
          </div>
          <div className="flex gap-4">
            <Lock className="h-8 w-8 shrink-0 text-purple-400" />
            <div>
              <h3 className="text-sm font-semibold text-white">Privacy &amp; Discreet Billing</h3>
              <p className="mt-1 text-xs leading-relaxed text-zinc-400">
                Zero card storage on our servers and one-click account deletion anytime.
              </p>
            </div>
          </div>
          <div className="flex gap-4">
            <ShieldCheck className="h-8 w-8 shrink-0 text-emerald-400" />
            <div>
              <h3 className="text-sm font-semibold text-white">100% Verified 18+</h3>
              <p className="mt-1 text-xs leading-relaxed text-zinc-400">
                Every title passes licensing audit and 18 U.S.C. § 2257 age verification.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Pricing Plans */}
      <PricingSection plans={plans} isAuthenticated={Boolean(user)} />
    </div>
  );
}
