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
  currentTier?: string;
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
  const [currentTier, setCurrentTier] = useState<string>("FREE");
  const [posterSrc, setPosterSrc] = useState<string>(thumbnailUrl);

  useEffect(() => {
    setPosterSrc(thumbnailUrl);
  }, [thumbnailUrl]);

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
          if (data.currentTier) setCurrentTier(data.currentTier);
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

  const planPriceMap: Record<string, { price: string; features: string }> = {
    BASIC: { price: "R$ 29,90/mês", features: "Full HD 1080p sem anúncios" },
    PREMIUM: { price: "R$ 49,90/mês", features: "Ultra HD 4K e Lançamentos Exclusivos" },
    VIP: { price: "R$ 89,90/mês", features: "Acesso Total Ilimitado e Cenas Sem Corte" },
  };

  const planInfo = planPriceMap[requiredTier.toUpperCase()] || {
    price: "R$ 29,90/mês",
    features: "Streaming de Alta Qualidade sem anúncios",
  };

  return (
    <div className="relative aspect-video w-full overflow-hidden rounded-2xl border border-white/10 bg-black shadow-2xl">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={posterSrc}
        alt={title}
        onError={() => setPosterSrc(`/api/thumbnails/${encodeURIComponent(slug)}`)}
        className={`h-full w-full object-cover ${state === "locked" ? "opacity-25 blur-md" : "opacity-60"}`}
      />

      {state === "loading" && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/60 text-sm text-zinc-300">
          Validando acesso protegido ao player...
        </div>
      )}

      {state === "locked" && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/85 p-6 text-center z-10 backdrop-blur-sm">
          <div className="mb-2.5 inline-flex items-center gap-1.5 rounded-full border border-rose-500/40 bg-rose-600/20 px-3.5 py-1 text-xs font-semibold text-rose-300">
            <Lock className="h-3.5 w-3.5" />
            CONTEÚDO EXCLUSIVO DO PLANO {requiredTier}
          </div>

          <h2 className="font-serif text-2xl font-bold text-white sm:text-3xl max-w-xl">
            Desbloqueie este vídeo agora mesmo
          </h2>

          <p className="mt-2 max-w-lg text-xs leading-relaxed text-zinc-300 sm:text-sm">
            {currentTier === "FREE" ? (
              <>Você está no <strong>Plano FREE</strong>. Faça upgrade para o <strong>Plano {requiredTier}</strong> para assistir a esta produção completa e sem anúncios.</>
            ) : (
              <>Este conteúdo requer o <strong>Plano {requiredTier}</strong>. Faça upgrade do seu plano para liberar imediatamente.</>
            )}
          </p>

          <div className="my-3.5 flex flex-wrap items-center justify-center gap-2 text-[11px] text-zinc-300">
            <span className="rounded-md bg-white/10 px-2.5 py-1">⚡ {planInfo.price} (desde R$ 0,99/dia)</span>
            <span className="rounded-md bg-white/10 px-2.5 py-1">✨ {planInfo.features}</span>
            <span className="rounded-md bg-white/10 px-2.5 py-1">🔒 Pix 100% discreto</span>
            <span className="rounded-md bg-white/10 px-2.5 py-1">✓ Liberação em 10s</span>
          </div>

          <div className="mt-3 flex flex-wrap justify-center gap-3">
            <Link
              href="/#planos"
              className="inline-flex items-center gap-2 rounded-xl bg-[#ff9000] px-6 py-3 text-xs font-black uppercase tracking-wider text-black shadow-lg shadow-[#ff9000]/25 transition hover:bg-[#ffa31a] hover:scale-[1.02]"
            >
              <Play className="h-3.5 w-3.5 fill-current" />
              Liberar {requiredTier} via Pix ({planInfo.price})
            </Link>

            <Link
              href="/#planos"
              className="rounded-xl border border-white/15 bg-white/5 px-5 py-3 text-xs font-semibold text-zinc-200 transition hover:bg-white/10"
            >
              Ver Todos os Planos
            </Link>

            <Link
              href="/login"
              className="rounded-xl border border-white/10 bg-black/40 px-4 py-3 text-xs font-medium text-zinc-400 transition hover:text-white"
            >
              Já é assinante? Entrar
            </Link>
          </div>
        </div>
      )}

      {state === "authorized" && streamInfo && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-gradient-to-t from-black/90 via-black/40 to-black/50 p-6 text-center">
          {streamInfo.provider === "embed" ? (
            <div className="relative h-full w-full overflow-hidden rounded-xl bg-black">
              <iframe
                src={streamInfo.playbackUrl}
                title={title}
                allowFullScreen
                sandbox="allow-scripts allow-same-origin allow-presentation"
                className="absolute inset-0 h-full w-full border-0"
              />
              {/* Badges de marca proprietária Noirvé cobrindo áreas de logotipos externos */}
              <div className="pointer-events-none absolute top-3 left-3 z-10 flex items-center gap-1.5 rounded-lg border border-white/10 bg-black/85 px-2.5 py-1 text-[11px] font-bold tracking-wider text-white shadow-lg backdrop-blur-md uppercase">
                <span className="h-2 w-2 rounded-full bg-rose-500 animate-pulse" />
                Noirvé Cinema
              </div>
              <div className="pointer-events-none absolute top-3 right-3 z-10 flex items-center gap-1 rounded-lg border border-white/10 bg-black/85 px-2 py-1 text-[10px] font-semibold text-rose-300 shadow-lg backdrop-blur-md uppercase">
                4K UHD
              </div>
            </div>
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
