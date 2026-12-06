"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Lock, Play, ShieldCheck, X } from "lucide-react";
import { TrafficJunkyPixel } from "@/components/TrafficJunkyPixel";
import { initiateCheckoutRequest } from "@/lib/payments/client-checkout";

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

const FREE_PREVIEW_SECONDS = 8;
const PAID_TIERS = new Set(["BASIC", "PREMIUM", "VIP", "ADMIN"]);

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
  const [currentTier, setCurrentTier] = useState<string>("VISITOR");
  const [posterSrc, setPosterSrc] = useState<string>(thumbnailUrl);
  const [previewSecondsLeft, setPreviewSecondsLeft] = useState<number>(FREE_PREVIEW_SECONDS);
  const [previewExpired, setPreviewExpired] = useState<boolean>(false);

  const [expressOpen, setExpressOpen] = useState<boolean>(false);
  const [expressEmail, setExpressEmail] = useState<string>("");
  const [expressLoading, setExpressLoading] = useState<boolean>(false);
  const [expressError, setExpressError] = useState<string | null>(null);
  const [pendingPixel, setPendingPixel] = useState<{
    transactionId: string;
    amountCents: number;
    description: string;
  } | null>(null);
  const redirectUrlRef = useRef<string | null>(null);

  useEffect(() => {
    setPosterSrc(thumbnailUrl);
  }, [thumbnailUrl]);

  useEffect(() => {
    let active = true;
    setPreviewExpired(false);
    setPreviewSecondsLeft(FREE_PREVIEW_SECONDS);

    fetch(`/api/videos/${encodeURIComponent(slug)}/stream`)
      .then(async (res) => {
        const data = (await res.json()) as StreamResponse;
        if (!active) return;
        if (data.currentTier) setCurrentTier(data.currentTier.toUpperCase());
        if (res.ok && data.stream) {
          setStreamInfo(data.stream);
          setState("authorized");
        } else {
          setState("locked");
        }
      })
      .catch(() => {
        if (active) {
          setState("locked");
        }
      });
    return () => {
      active = false;
    };
  }, [slug]);

  const isPaidMember = PAID_TIERS.has(currentTier.toUpperCase());

  // Enforce 15s timed preview for non-subscribers watching FREE preview videos
  useEffect(() => {
    if (state !== "authorized" || isPaidMember) return;

    const storageKey = `noirve_preview_done:${slug}`;
    try {
      if (window.sessionStorage.getItem(storageKey) === "1") {
        setPreviewSecondsLeft(0);
        setPreviewExpired(true);
        return;
      }
    } catch {
      // ignore storage errors
    }

    const interval = window.setInterval(() => {
      setPreviewSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(interval);
          setPreviewExpired(true);
          setExpressError(null);
          setExpressOpen(true);
          try {
            window.sessionStorage.setItem(storageKey, "1");
          } catch {
            // ignore
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(interval);
  }, [state, isPaidMember, slug]);

  const planPriceMap: Record<string, { price: string; features: string }> = {
    BASIC: { price: "R$ 14,90/mês", features: "Full HD 1080p sem anúncios" },
    PREMIUM: { price: "R$ 29,90/mês", features: "Ultra HD 4K e Lançamentos Exclusivos" },
    VIP: { price: "R$ 49,90/mês", features: "Acesso Total Ilimitado e Cenas Sem Corte" },
  };

  const planInfo = planPriceMap[requiredTier.toUpperCase()] || {
    price: "R$ 7,90 (7 dias)",
    features: "Acervo Completo BR & 4K sem anúncios",
  };

  async function handleExpressCheckout(e: React.FormEvent) {
    e.preventDefault();
    setExpressError(null);
    setExpressLoading(true);
    const result = await initiateCheckoutRequest({
      planSlug: "trial7",
      billingCycle: "MONTHLY",
      email: expressEmail,
      fallbackCents: 790,
      fallbackLabel: "PASSE 7 DIAS",
    });

    if (
      result.ok &&
      result.checkoutUrl &&
      result.transactionId &&
      typeof result.amountCents === "number" &&
      result.description
    ) {
      redirectUrlRef.current = result.checkoutUrl;
      setPendingPixel({
        transactionId: result.transactionId,
        amountCents: result.amountCents,
        description: result.description,
      });
      return;
    }

    setExpressError(result.error || "Erro ao gerar Pix. Tente novamente.");
    setExpressLoading(false);
  }

  const showPaywall = state === "locked" || (state === "authorized" && !isPaidMember && previewExpired);

  return (
    <>
      <div className="relative aspect-video w-full overflow-hidden rounded-2xl border border-white/10 bg-black shadow-2xl">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={posterSrc}
          alt={title}
          onError={() => setPosterSrc(`/api/thumbnails/${encodeURIComponent(slug)}`)}
          className={`h-full w-full object-cover ${showPaywall ? "opacity-25 blur-md" : "opacity-60"}`}
        />

        {state === "loading" && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/60 text-sm text-zinc-300">
            Carregando prévia protegida...
          </div>
        )}

        {showPaywall && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/85 p-5 sm:p-6 text-center z-20 backdrop-blur-sm">
            <div className="mb-2.5 inline-flex items-center gap-1.5 rounded-full border border-[#ff9000]/50 bg-[#ff9000]/15 px-3.5 py-1 text-[11px] font-black uppercase tracking-wider text-[#ff9000]">
              <Lock className="h-3.5 w-3.5" />
              {previewExpired
                ? "Prévia Grátis Encerrada"
                : `Conteúdo Exclusivo • Plano ${requiredTier}`}
            </div>

            <h2 className="font-sans text-xl font-black uppercase text-white sm:text-3xl max-w-xl">
              {previewExpired
                ? "Desbloqueie o vídeo completo agora"
                : "Libere este vídeo e todo o acervo VIP"}
            </h2>

            <p className="mt-2 max-w-lg text-xs leading-relaxed text-zinc-300 sm:text-sm">
              Teste 7 dias completos em 4K sem anúncios por apenas{" "}
              <strong className="text-[#ff9000]">R$ 7,90 no Pix</strong> — acesso imediato em segundos.
            </p>

            <div className="my-3.5 flex flex-wrap items-center justify-center gap-2 text-[11px] text-zinc-300">
              <span className="rounded-md bg-white/10 px-2.5 py-1">⚡ Passe 7 Dias R$ 7,90</span>
              <span className="rounded-md bg-white/10 px-2.5 py-1">✨ {planInfo.features}</span>
              <span className="rounded-md bg-white/10 px-2.5 py-1">🔒 Pix 100% discreto</span>
            </div>

            <div className="mt-2 flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setExpressError(null);
                  setExpressOpen(true);
                }}
                className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#ff9000] px-6 py-3 text-xs sm:text-sm font-black uppercase tracking-wider text-black shadow-lg shadow-[#ff9000]/25 transition hover:bg-[#ffa31a] hover:scale-[1.02]"
              >
                <Play className="h-3.5 w-3.5 fill-current" />
                Desbloquear por R$ 7,90 no Pix →
              </button>

              <Link
                href="/#planos"
                className="rounded-xl border border-white/15 bg-white/5 px-5 py-3 text-xs font-semibold text-zinc-200 transition hover:bg-white/10"
              >
                Ver Planos Mensais
              </Link>

              <Link
                href="/login"
                className="rounded-xl border border-white/10 bg-black/40 px-4 py-3 text-xs font-medium text-zinc-400 transition hover:text-white"
              >
                Já assina? Entrar
              </Link>
            </div>
          </div>
        )}

        {state === "authorized" && streamInfo && !showPaywall && (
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
                <div className="pointer-events-none absolute top-3 left-3 z-10 flex items-center gap-1.5 rounded-lg border border-white/10 bg-black/85 px-2.5 py-1 text-[11px] font-bold tracking-wider text-white shadow-lg backdrop-blur-md uppercase">
                  <span className="h-2 w-2 rounded-full bg-rose-500 animate-pulse" />
                  {isPaidMember
                    ? "Noirvé Cinema VIP"
                    : `Prévia Grátis • ${previewSecondsLeft}s`}
                </div>
                {!isPaidMember && (
                  <button
                    type="button"
                    onClick={() => {
                      setExpressError(null);
                      setExpressOpen(true);
                    }}
                    className="absolute top-3 right-3 z-10 cursor-pointer rounded-lg bg-[#ff9000] px-3 py-1 text-[10px] font-black text-black shadow-lg uppercase hover:bg-[#ffa31a]"
                  >
                    Liberar Completo R$ 7,90
                  </button>
                )}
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

      {expressOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm">
          <div className="relative w-full max-w-md rounded-2xl border border-[#ff9000]/50 bg-[#111114] p-6 sm:p-7 shadow-2xl">
            <button
              type="button"
              onClick={() => {
                setExpressOpen(false);
                setExpressLoading(false);
              }}
              className="absolute top-4 right-4 cursor-pointer rounded-lg p-1.5 text-zinc-400 hover:bg-white/10 hover:text-white"
              aria-label="Fechar"
            >
              <X className="h-4 w-4" />
            </button>

            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#ff9000]/40 bg-[#ff9000]/10 px-3 py-0.5 text-[10px] font-black uppercase tracking-wider text-[#ff9000]">
              ⚡ Desbloqueio Imediato • Passe 7 Dias
            </span>

            <h3 className="mt-3 text-xl font-black uppercase tracking-tight text-white">
              Liberar por R$ 7,90 no Pix
            </h3>
            <p className="mt-1 text-xs text-zinc-400">
              Digite apenas seu e-mail para liberar este vídeo completo e todo o acervo por 7 dias após o Pix.
            </p>

            <form onSubmit={handleExpressCheckout} className="mt-5 space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-zinc-300">
                  E-mail para receber o acesso VIP
                </label>
                <input
                  type="email"
                  required
                  autoFocus
                  placeholder="seuemail@exemplo.com"
                  value={expressEmail}
                  onChange={(e) => setExpressEmail(e.target.value)}
                  className="w-full rounded-xl border border-[#2a2a2a] bg-black/70 px-4 py-3 text-sm text-white placeholder-zinc-500 outline-none focus:border-[#ff9000]"
                />
              </div>

              {expressError && (
                <p className="rounded-lg border border-rose-500/30 bg-rose-950/30 px-3 py-2 text-xs text-rose-300">
                  {expressError}
                </p>
              )}

              <button
                type="submit"
                disabled={expressLoading}
                className="w-full cursor-pointer rounded-xl bg-[#ff9000] py-3.5 text-sm font-black uppercase tracking-wider text-black shadow-lg shadow-[#ff9000]/25 transition hover:bg-[#ffa31a] disabled:opacity-60"
              >
                {expressLoading ? "Gerando Pix..." : "Pagar R$ 7,90 com Pix Agora →"}
              </button>
            </form>

            <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3 text-[11px] text-zinc-400">
              <span className="inline-flex items-center gap-1">
                <Lock className="h-3 w-3 text-[#ff9000]" />
                Fatura discreta (S6XPay)
              </span>
              <Link href="/login" className="font-semibold text-[#ff9000] hover:underline">
                Já tenho conta
              </Link>
            </div>
          </div>
        </div>
      )}

      {pendingPixel && (
        <TrafficJunkyPixel
          transactionId={pendingPixel.transactionId}
          amountCents={pendingPixel.amountCents}
          description={pendingPixel.description}
          onSettled={() => {
            if (redirectUrlRef.current) {
              window.location.href = redirectUrlRef.current;
            }
          }}
        />
      )}
    </>
  );
}
