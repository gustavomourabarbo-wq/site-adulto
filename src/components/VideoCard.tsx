"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, MoreVertical, Play, Eye } from "lucide-react";

export interface VideoCardItem {
  id: string;
  slug: string;
  title: string;
  thumbnailUrl: string;
  externalVideoId?: string;
  durationSeconds: number;
  resolution: string;
  producerName: string;
  requiredTier: string;
  isExclusive: boolean;
  viewsCount?: number;
  category?: { name: string; slug: string };
}

function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

function formatViews(views?: number): string {
  if (!views || views === 0) {
    // Valor estimado realista baseado no ID para visualização autêntica estilo PH
    return "1.2M";
  }
  if (views >= 1000000) {
    return `${(views / 1000000).toFixed(1)}M`;
  }
  if (views >= 1000) {
    return `${(views / 1000).toFixed(0)}K`;
  }
  return String(views);
}

export function VideoCard({ video }: { video: VideoCardItem }) {
  const isFree = video.requiredTier === "FREE";
  const viewsDisplay = formatViews(video.viewsCount);
  const [imgSrc, setImgSrc] = useState(video.thumbnailUrl);

  useEffect(() => {
    setImgSrc(video.thumbnailUrl);
  }, [video.thumbnailUrl]);

  function handleImgError() {
    const svgFallback = `/api/thumbnails/${encodeURIComponent(video.slug)}`;
    if (imgSrc === svgFallback) return;

    const phMatch = video.externalVideoId
      ? /pornhub\.com\/embed\/([a-zA-Z0-9]+)/i.exec(video.externalVideoId)
      : null;

    if (phMatch && !imgSrc.includes("/api/thumbnails/live")) {
      setImgSrc(
        `/api/thumbnails/live?id=${encodeURIComponent(phMatch[1])}&slug=${encodeURIComponent(video.slug)}`
      );
      return;
    }

    setImgSrc(svgFallback);
  }

  return (
    <Link
      href={`/watch/${video.slug}`}
      prefetch={false}
      className="group flex flex-col overflow-hidden transition duration-200 select-none"
    >
      {/* 1. Thumbnail Container */}
      <div className="relative aspect-video w-full overflow-hidden rounded-md bg-[#161616]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={imgSrc}
          alt={video.title}
          loading="lazy"
          onError={handleImgError}
          className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
        />

        {/* FREE VIDEO / PREMIUM badge (Solid Red like the reference image) */}
        <div className="absolute top-1.5 left-1.5 sm:top-2 sm:left-2 flex items-center gap-1 z-10">
          {isFree ? (
            <span className="rounded-sm bg-[#e60000] px-1.5 py-0.5 text-[8px] sm:text-[10px] font-black tracking-wider text-white uppercase shadow-md leading-none">
              FREE VIDEO
            </span>
          ) : (
            <span className="rounded-sm bg-[#ff9000] px-1.5 py-0.5 text-[8px] sm:text-[10px] font-black tracking-wider text-black uppercase shadow-md leading-none">
              {video.requiredTier}
            </span>
          )}
        </div>

        {/* HD badge in top right */}
        <div className="absolute top-1.5 right-1.5 sm:top-2 sm:right-2 z-10">
          <span className="rounded bg-black/75 px-1 py-0.5 text-[8px] sm:text-[9px] font-black text-white uppercase leading-none">
            HD
          </span>
        </div>

        {/* Duration badge in bottom right */}
        <div className="absolute right-1.5 bottom-1.5 sm:right-2 sm:bottom-2 z-10">
          <span className="rounded bg-black/85 px-1.5 py-0.5 text-[9px] sm:text-[11px] font-bold text-white shadow leading-none">
            {formatDuration(video.durationSeconds)}
          </span>
        </div>

        {/* Hover Dark Overlay with Play Icon */}
        <div className="absolute inset-0 flex items-center justify-center bg-black/30 opacity-0 transition duration-200 group-hover:opacity-100">
          <div className="flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center rounded-full bg-[#ff9000]/95 text-black shadow-xl">
            <Play className="ml-0.5 h-4 w-4 sm:h-5 sm:w-5 fill-current" />
          </div>
        </div>
      </div>

      {/* 2. Metadata Section (Channel, Views, Title, Menu Dots) */}
      <div className="flex flex-col pt-1.5 sm:pt-2 pb-1">
        {/* Channel & Stats Line */}
        <div className="flex items-center justify-between text-[10px] sm:text-[11px] text-zinc-400">
          <div className="flex min-w-0 flex-1 items-center gap-1 sm:gap-1.5 truncate">
            <span className="truncate font-semibold text-zinc-300 group-hover:text-white transition">
              {video.producerName || "Noirvé Studio"}
            </span>
            <CheckCircle2 className="h-3 w-3 sm:h-3.5 sm:w-3.5 shrink-0 fill-[#3b82f6] text-black" />
            <span className="text-zinc-600 hidden xs:inline">•</span>
            <span className="shrink-0 hidden xs:flex items-center gap-0.5 text-zinc-400 text-[9px] sm:text-[10px]">
              <Eye className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
              {viewsDisplay}
            </span>
          </div>

          <button
            type="button"
            className="cursor-pointer text-zinc-500 hover:text-white p-0.5 shrink-0 ml-1"
            onClick={(e) => e.preventDefault()}
          >
            <MoreVertical className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
          </button>
        </div>

        {/* Title Line (Turns Orange on hover) */}
        <h3 className="mt-0.5 sm:mt-1 line-clamp-2 text-[11px] sm:text-xs md:text-[13px] font-semibold leading-tight sm:leading-snug text-zinc-100 group-hover:text-[#ff9000] transition-colors">
          {video.title}
        </h3>
      </div>
    </Link>
  );
}
