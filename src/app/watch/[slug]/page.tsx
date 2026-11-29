import Link from "next/link";
import { notFound } from "next/navigation";
import { Flag, ShieldCheck, Sparkles, Tag } from "lucide-react";
import { prisma } from "@/lib/db";
import { VideoPlayerClient } from "@/components/VideoPlayerClient";

export const dynamic = "force-dynamic";

export default async function WatchPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const video = await prisma.video.findUnique({
    where: { slug },
    include: { category: true },
  });

  if (!video || video.status !== "PUBLISHED") {
    notFound();
  }

  const tags: string[] = JSON.parse(video.tagsJson || "[]");

  return (
    <div className="mx-auto max-w-6xl px-3 py-6 sm:px-6 sm:py-10">
      <VideoPlayerClient
        slug={video.slug}
        title={video.title}
        thumbnailUrl={video.thumbnailUrl}
        requiredTier={video.requiredTier}
      />

      {video.requiredTier !== "FREE" && (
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
                Assine a partir de US$ 9,90/mês para liberar este e todos os outros vídeos em Full HD/4K sem anúncios.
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
    </div>
  );
}
