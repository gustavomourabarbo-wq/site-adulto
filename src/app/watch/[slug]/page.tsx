import Link from "next/link";
import { notFound } from "next/navigation";
import { Flag, Sparkles, ShieldCheck, Tag } from "lucide-react";
import { VideoPlayerClient } from "@/components/VideoPlayerClient";
import { VideoCard } from "@/components/VideoCard";
import { getResilientVideoBySlug, getResilientVideos } from "@/lib/cached-data";

export const dynamic = "force-dynamic";

export default async function WatchPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [video, popularVideos] = await Promise.all([
    getResilientVideoBySlug(slug),
    getResilientVideos({ sort: "popular", take: 12 }),
  ]);

  if (!video || video.status !== "PUBLISHED") {
    notFound();
  }

  const tags: string[] = JSON.parse(video.tagsJson || "[]");
  const relatedVideos = popularVideos
    .filter((v) => v.id !== video.id)
    .slice(0, 8);

  return (
    <div className="mx-auto max-w-6xl px-3 py-6 sm:px-6 sm:py-10">
      <VideoPlayerClient
        slug={video.slug}
        title={video.title}
        thumbnailUrl={video.thumbnailUrl}
        requiredTier={video.requiredTier}
      />

      {video.requiredTier !== "FREE" ? (
        <div className="mt-4 flex flex-col sm:flex-row items-center justify-between gap-3 sm:gap-4 rounded-xl border border-rose-500/30 bg-gradient-to-r from-rose-950/40 via-purple-950/30 to-black p-3.5 sm:p-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-rose-600/25 text-rose-300">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <h4 className="text-sm font-semibold text-white">
                Título Exclusivo para Assinantes {video.requiredTier}
              </h4>
              <p className="text-xs text-zinc-300">
                Assine a partir de R$ 29,90/mês para liberar este e todos os outros vídeos em Full HD/4K sem anúncios.
              </p>
            </div>
          </div>
          <Link
            href="/#planos"
            className="w-full sm:w-auto text-center shrink-0 rounded-xl bg-gradient-to-r from-rose-600 to-purple-700 px-5 py-2.5 text-xs font-bold text-white shadow hover:brightness-110"
          >
            Assinar Plano {video.requiredTier}
          </Link>
        </div>
      ) : (
        <div className="mt-4 flex flex-col sm:flex-row items-center justify-between gap-3 sm:gap-4 rounded-xl border border-[#ff9000]/40 bg-gradient-to-r from-[#241604] via-[#171108] to-black p-3.5 sm:p-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#ff9000]/20 text-[#ff9000]">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-white">
                Gostou da prévia grátis? Libere +3.400 vídeos exclusivos em 4K
              </h4>
              <p className="text-xs text-zinc-300">
                Acesso imediato após pagamento discreto via Pix ou Cartão, a partir de R$ 29,90/mês.
              </p>
            </div>
          </div>
          <Link
            href="/#planos"
            className="w-full sm:w-auto text-center shrink-0 rounded-xl bg-[#ff9000] px-5 py-2.5 text-xs font-black uppercase tracking-wider text-black shadow hover:bg-[#ffa31a]"
          >
            Liberar Acesso VIP via Pix →
          </Link>
        </div>
      )}

      <div className="mt-6 flex flex-col justify-between gap-4 sm:gap-6 border-b border-white/10 pb-6 md:flex-row md:items-start">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-400">
            <span className="rounded bg-rose-600/20 px-2 py-0.5 font-semibold text-rose-300">
              {video.requiredTier}
            </span>
            <span>{video.category.name}</span>
            <span>•</span>
            <span>{video.resolution}</span>
            <span>•</span>
            <span>{video.viewsCount.toLocaleString("pt-BR")} visualizações</span>
          </div>
          <h1 className="mt-2 font-serif text-xl sm:text-2xl md:text-3xl font-semibold text-white">
            {video.title}
          </h1>
          <p className="mt-3 max-w-3xl text-sm leading-relaxed text-zinc-300">
            {video.description}
          </p>
          <p className="mt-3 text-xs text-zinc-400">
            Produtora / Estúdio: <strong className="text-zinc-200">{video.producerName}</strong>
          </p>
        </div>

        <div className="flex shrink-0 flex-col gap-2">
          <div className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/25 bg-emerald-950/30 px-3 py-2 text-xs text-emerald-300">
            <ShieldCheck className="h-4 w-4" />
            Elenco Verificado 18+ (§ 2257)
          </div>
          <Link
            href={`/report?videoId=${video.id}`}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-xs text-zinc-300 hover:bg-white/10"
          >
            <Flag className="h-3.5 w-3.5" />
            Denunciar / Remover
          </Link>
        </div>
      </div>

      {tags.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <Tag className="h-3.5 w-3.5 text-zinc-500" />
          {tags.map((t) => (
            <Link
              key={t}
              href={`/catalog?q=${encodeURIComponent(t)}`}
              className="rounded-full border border-white/10 bg-[#121218] px-3 py-1 text-xs text-zinc-300 hover:border-rose-500/40"
            >
              #{t}
            </Link>
          ))}
        </div>
      )}

      {relatedVideos.length > 0 && (
        <section className="mt-10 border-t border-white/10 pt-8">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-sans text-base sm:text-lg font-black uppercase tracking-wider text-white">
              Mais Vídeos Exclusivos em Alta
            </h2>
            <Link
              href="/#planos"
              className="text-xs font-bold uppercase tracking-wide text-[#ff9000] hover:underline"
            >
              Liberar Tudo via Pix →
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 sm:gap-4">
            {relatedVideos.map((v) => (
              <VideoCard key={v.id} video={v} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
