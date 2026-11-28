import Link from "next/link";
import { Clock, Lock, Play, Sparkles } from "lucide-react";

export interface VideoCardItem {
  id: string;
  slug: string;
  title: string;
  thumbnailUrl: string;
  durationSeconds: number;
  resolution: string;
  producerName: string;
  requiredTier: string;
  isExclusive: boolean;
  category?: { name: string; slug: string };
}

function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

export function VideoCard({ video }: { video: VideoCardItem }) {
  const isFree = video.requiredTier === "FREE";

  return (
    <Link
      href={`/watch/${video.slug}`}
      className="group relative flex flex-col overflow-hidden rounded-xl border border-white/10 bg-[#121218] transition duration-300 hover:-translate-y-1 hover:border-rose-500/40 hover:shadow-xl hover:shadow-rose-950/20"
    >
      <div className="relative aspect-video w-full overflow-hidden bg-zinc-900">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={video.thumbnailUrl}
          alt={video.title}
          className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/30" />

        <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
          <span
            className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-bold tracking-wider uppercase ${
              isFree
                ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
                : video.requiredTier === "VIP"
                ? "bg-purple-600/80 text-white"
                : "bg-rose-600/85 text-white"
            }`}
          >
            {!isFree && <Lock className="h-2.5 w-2.5" />}
            {video.requiredTier}
          </span>
          {video.isExclusive && (
            <span className="inline-flex items-center gap-1 rounded-md bg-black/70 px-2 py-0.5 text-[10px] font-semibold text-amber-300">
              <Sparkles className="h-2.5 w-2.5" />
              Exclusive
            </span>
          )}
        </div>

        <div className="absolute right-2.5 bottom-2.5 flex items-center gap-2 text-[11px] font-medium text-zinc-200">
          <span className="rounded bg-black/75 px-1.5 py-0.5">{video.resolution}</span>
          <span className="inline-flex items-center gap-1 rounded bg-black/75 px-1.5 py-0.5">
            <Clock className="h-3 w-3 text-zinc-400" />
            {formatDuration(video.durationSeconds)}
          </span>
        </div>

        <div className="absolute inset-0 flex items-center justify-center opacity-0 transition duration-300 group-hover:opacity-100">
          <span className="flex items-center gap-1.5 rounded-full bg-rose-600/95 px-3.5 py-1.5 text-xs font-bold text-white shadow-xl backdrop-blur-sm transition group-hover:scale-105">
            <Play className="h-3.5 w-3.5 fill-current" />
            {isFree ? "Assistir Grátis" : `Plano ${video.requiredTier}`}
          </span>
        </div>
      </div>

      <div className="flex flex-1 flex-col justify-between p-4">
        <div>
          <h3 className="line-clamp-1 text-sm font-semibold text-zinc-100 group-hover:text-rose-400">
            {video.title}
          </h3>
          <p className="mt-1 text-xs text-zinc-400">
            {video.producerName}
            {video.category ? ` • ${video.category.name}` : ""}
          </p>
        </div>
      </div>
    </Link>
  );
}
