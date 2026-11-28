"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Lock, Play, ShieldCheck } from "lucide-react";

interface StreamResponse {
  stream?: {
    provider: string;
    playbackUrl: string;
    format: string;
    expiresAt: number;
  };
  error?: string;
  requiredTier?: string;
}

export function VideoPlayerClient({
  slug,
  title,
  thumbnailUrl,
  requiredTier,
}: {
  slug: string;
  title: string;
  thumbnailUrl: string;
  requiredTier: string;
}) {
  const [state, setState] = useState<"loading" | "authorized" | "locked">("loading");
  const [streamInfo, setStreamInfo] = useState<StreamResponse["stream"] | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch(`/api/videos/${encodeURIComponent(slug)}/stream`)
      .then(async (res) => {
        const data = (await res.json()) as StreamResponse;
        if (!active) return;
        if (res.ok && data.stream) {
          setStreamInfo(data.stream);
          setState("authorized");
        } else {
          setErrorMsg(data.error || "Assinatura necessária.");
          setState("locked");
        }
      })
      .catch(() => {
        if (active) {
          setErrorMsg("Erro ao validar acesso ao stream.");
          setState("locked");
        }
      });
    return () => {
      active = false;
    };
  }, [slug]);

  return (
    <div className="relative aspect-video w-full overflow-hidden rounded-2xl border border-white/10 bg-black shadow-2xl">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={thumbnailUrl}
        alt={title}
        className={`h-full w-full object-cover ${state === "locked" ? "opacity-35 blur-sm" : "opacity-60"}`}
      />

      {state === "loading" && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/60 text-sm text-zinc-300">
          Validating protected temporary stream URL...
        </div>
      )}

      {state === "locked" && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/70 p-6 text-center">
          <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-full border border-rose-500/40 bg-rose-600/20 text-rose-400">
            <Lock className="h-6 w-6" />
          </div>
          <h2 className="font-serif text-2xl font-semibold text-white">
            Exclusive Content ({requiredTier})
          </h2>
          <p className="mt-2 max-w-md text-xs text-zinc-300">{errorMsg}</p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <Link
              href="/#planos"
              className="rounded-xl bg-gradient-to-r from-rose-600 to-purple-700 px-5 py-2.5 text-xs font-semibold text-white"
            >
              Subscribe to {requiredTier} Plan
            </Link>
            <Link
              href="/login"
              className="rounded-xl border border-white/15 bg-white/5 px-5 py-2.5 text-xs font-semibold text-zinc-200"
            >
              Already a member? Sign in
            </Link>
          </div>
        </div>
      )}

      {state === "authorized" && streamInfo && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-gradient-to-t from-black/90 via-black/40 to-black/50 p-6 text-center">
          {streamInfo.provider === "embed" ? (
            <iframe
              src={streamInfo.playbackUrl}
              title={title}
              allowFullScreen
              sandbox="allow-scripts allow-same-origin allow-presentation"
              className="h-full w-full rounded-xl border-0"
            />
          ) : streamInfo.provider === "bunny" ? (
            <video
              controls
              playsInline
              poster={thumbnailUrl}
              src={streamInfo.playbackUrl}
              className="h-full w-full rounded-xl object-contain"
            />
          ) : (
            <>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/15 px-3 py-1 text-[11px] font-semibold text-emerald-300">
                <ShieldCheck className="h-3.5 w-3.5" />
                Acesso Liberado via Token Temporário
              </span>
              <div className="mt-4 flex h-16 w-16 items-center justify-center rounded-full bg-rose-600 text-white shadow-xl">
                <Play className="ml-1 h-7 w-7 fill-current" />
              </div>
              <p className="mt-4 max-w-lg text-xs text-zinc-300">
                URL assinada válida até{" "}
                {new Date(streamInfo.expiresAt * 1000).toLocaleTimeString("pt-BR")}.
              </p>
              <code className="mt-2 max-w-xl truncate rounded bg-black/70 px-3 py-1 text-[10px] text-zinc-400">
                {streamInfo.playbackUrl}
              </code>
            </>
          )}
        </div>
      )}
    </div>
  );
}
