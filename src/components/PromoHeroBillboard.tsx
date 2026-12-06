"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ChevronRight, Flame, Lock, Play, RotateCcw, ShieldCheck, X } from "lucide-react";
import { TrafficJunkyPixel } from "@/components/TrafficJunkyPixel";
import { initiateCheckoutRequest } from "@/lib/payments/client-checkout";

const HOT_TAGS = [
  { name: "brasileiras", slug: "amateur" },
  { name: "casadas", slug: "couples" },
  { name: "novinhas", slug: "teen" },
  { name: "loiras", slug: "blonde" },
  { name: "morenas", slug: "brunette" },
  { name: "milf", slug: "milf" },
  { name: "anal", slug: "anal" },
  { name: "massagem", slug: "massage" },
  { name: "pov", slug: "pov" },
  { name: "creampie", slug: "creampie" },
  { name: "boquete", slug: "blowjob" },
  { name: "rabudas", slug: "big-ass" },
  { name: "solo", slug: "solo-and-masturbation" },
  { name: "exclusivos br", slug: "originals" },
];

const TEASERS = [
  {
    id: "t1",
    label: "🔥 Motel Sem Censura (BR)",
    src: "/teasers/teaser-1.mp4",
    durationLabel: "14:28 completo",
  },
  {
    id: "t2",
    label: "💋 Casada Safada",
    src: "/teasers/teaser-2.mp4",
    durationLabel: "11:45 completo",
  },
  {
    id: "t3",
    label: "⚡ Flagra Amador",
    src: "/teasers/teaser-3.mp4",
    durationLabel: "09:52 completo",
  },
];

const TEASER_LOCK_SECONDS = 8;

export function PromoHeroBillboard() {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const redirectUrlRef = useRef<string | null>(null);

  const [selectedIdx, setSelectedIdx] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [locked, setLocked] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pendingPixel, setPendingPixel] = useState<{
    transactionId: string;
    amountCents: number;
    description: string;
  } | null>(null);

  const activeTeaser = TEASERS[selectedIdx];

  useEffect(() => {
    setElapsed(0);
    setLocked(false);
    const v = videoRef.current;
    if (v) {
      v.currentTime = 0;
      v.play().catch(() => {});
    }
  }, [selectedIdx]);

  function handleTimeUpdate() {
    const v = videoRef.current;
    if (!v || locked) return;
    const t = v.currentTime;
    setElapsed(Math.min(TEASER_LOCK_SECONDS, t));
    if (t >= TEASER_LOCK_SECONDS) {
      v.pause();
      setLocked(true);
    }
  }

  function handleReplay() {
    setLocked(false);
    setElapsed(0);
    const v = videoRef.current;
    if (v) {
      v.currentTime = 0;
      v.play().catch(() => {});
    }
  }

  async function handleTrialSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const result = await initiateCheckoutRequest({
      planSlug: "trial7",
      billingCycle: "MONTHLY",
      email,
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

    setError(result.error || "Não foi possível gerar o Pix agora.");
    setLoading(false);
  }

  const progressPct = Math.min(100, Math.round((elapsed / TEASER_LOCK_SECONDS) * 100));

  return (
    <div className="w-full">
      {/* 1. Pre-Sell Teaser + Micro-Offer Hero */}
      <div className="relative overflow-hidden border-b border-[#ff9000]/30 bg-gradient-to-b from-[#1a0d02] via-[#0c0a09] to-black">
        <div className="mx-auto grid max-w-7xl items-center gap-6 px-3 py-5 sm:px-6 sm:py-8 lg:grid-cols-12">
          {/* Left: Custom Native MP4 Teaser Player (Zero external watermark) */}
          <div className="lg:col-span-7">
            <div className="mb-2 flex flex-wrap items-center gap-1.5">
              {TEASERS.map((t, idx) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSelectedIdx(idx)}
                  className={`cursor-pointer rounded-full px-3 py-1 text-[11px] font-bold transition ${
                    selectedIdx === idx
                      ? "bg-[#ff9000] text-black shadow"
                      : "border border-white/15 bg-white/5 text-zinc-300 hover:bg-white/10"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div className="relative aspect-video w-full overflow-hidden rounded-xl border border-[#ff9000]/40 bg-black shadow-2xl">
              <video
                ref={videoRef}
                src={activeTeaser.src}
                autoPlay
                muted
                playsInline
                onTimeUpdate={handleTimeUpdate}
                onEnded={() => setLocked(true)}
                className={`h-full w-full object-cover transition duration-300 ${
                  locked ? "scale-105 opacity-30 blur-md" : "opacity-100"
                }`}
              />

              {/* Top Overlay Badges */}
              <div className="pointer-events-none absolute top-2.5 left-2.5 flex items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded bg-[#e60000] px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-white shadow">
                  <span className="h-1.5 w-1.5 rounded-full bg-white animate-pulse" />
                  PRÉVIA BR • 4K
                </span>
                <span className="rounded bg-black/80 px-2 py-0.5 text-[10px] font-bold text-[#ff9000]">
                  {activeTeaser.durationLabel}
                </span>
              </div>

              {/* Teaser Progress Bar */}
              {!locked && (
                <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 to-transparent p-3">
                  <div className="mb-1.5 flex items-center justify-between text-[10px] font-bold text-zinc-200">
                    <span>Assistindo prévia grátis ({Math.ceil(TEASER_LOCK_SECONDS - elapsed)}s)...</span>
                    <span className="text-[#ff9000]">SEM CENSURA NO VIP</span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/20">
                    <div
                      className="h-full bg-[#ff9000] transition-all duration-200"
                      style={{ width: `${progressPct}%` }}
                    />
                  </div>
                </div>
              )}

              {/* Climax Lock Overlay */}
              {locked && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/75 p-4 text-center backdrop-blur-sm">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#ff9000]/50 bg-[#ff9000]/15 px-3 py-1 text-[10px] font-black uppercase tracking-wider text-[#ff9000]">
                    <Lock className="h-3.5 w-3.5" />
                    Cena Completa Bloqueada
                  </span>
                  <h2 className="mt-2.5 font-sans text-lg sm:text-2xl font-black uppercase tracking-tight text-white">
                    Continue assistindo sem cortes agora
                  </h2>
                  <p className="mt-1 max-w-md text-xs text-zinc-300">
                    Libere este vídeo completo + <strong className="text-white">+3.460 produções</strong> sem anúncios por 7 dias pagando só <strong className="text-[#ff9000]">R$ 7,90 no Pix</strong>.
                  </p>
                  <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        setError(null);
                        setModalOpen(true);
                      }}
                      className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#ff9000] px-5 py-2.5 text-xs sm:text-sm font-black uppercase tracking-wider text-black shadow-xl transition hover:bg-[#ffa31a] hover:scale-105"
                    >
                      <Play className="h-4 w-4 fill-current" />
                      Desbloquear por R$ 7,90 no Pix
                    </button>
                    <button
                      type="button"
                      onClick={handleReplay}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-white/20 bg-white/10 px-3.5 py-2.5 text-xs font-semibold text-white hover:bg-white/20"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Rever prévia
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right: Direct Impulse Offer Card */}
          <div className="lg:col-span-5 flex flex-col justify-center rounded-2xl border border-[#ff9000]/40 bg-[#120e08]/95 p-5 sm:p-6 shadow-2xl">
            <span className="inline-flex w-fit items-center gap-1.5 rounded bg-[#ff9000]/20 px-2.5 py-1 text-[10px] font-black uppercase tracking-widest text-[#ff9000] border border-[#ff9000]/40">
              ⚡ PASSE TESTE 7 DIAS • OFERTA DE IMPULSO
            </span>

            <h1 className="mt-3 font-sans text-2xl sm:text-3xl font-black uppercase leading-tight tracking-tight text-white">
              Brasileiras &amp; Exclusivos em 4K{" "}
              <span className="text-[#ff9000]">Sem Censura</span>
            </h1>

            <p className="mt-2 text-xs sm:text-sm leading-relaxed text-zinc-300">
              Chega de pop-ups e vídeos cortados. Teste todo o acervo VIP por{" "}
              <strong className="text-white">7 dias por apenas R$ 7,90</strong> — liberação automática em segundos no Pix.
            </p>

            <div className="mt-4 flex items-baseline gap-2.5">
              <span className="text-xs text-zinc-500 line-through">De R$ 29,90</span>
              <span className="text-3xl sm:text-4xl font-black text-[#ff9000]">R$ 7,90</span>
              <span className="text-xs font-semibold text-zinc-300">/ 7 dias completos</span>
            </div>

            <ul className="mt-4 space-y-1.5 text-xs text-zinc-200">
              <li className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 shrink-0 text-[#ff9000]" />
                <span>Nome neutro na fatura e no Pix (S6XPay)</span>
              </li>
              <li className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 shrink-0 text-[#ff9000]" />
                <span>Sem renovação surpresa nem fidelidade</span>
              </li>
              <li className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 shrink-0 text-[#ff9000]" />
                <span>Player próprio 4K sem anúncios no celular</span>
              </li>
            </ul>

            <button
              type="button"
              onClick={() => {
                setError(null);
                setModalOpen(true);
              }}
              className="mt-5 inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#ffe600] px-6 py-3.5 text-sm font-black uppercase tracking-wider text-black shadow-2xl transition hover:bg-[#fff04d] active:scale-95"
            >
              <span>LIBERAR ACESSO AGORA • R$ 7,90</span>
              <ChevronRight className="h-5 w-5 stroke-[3]" />
            </button>

            <div className="mt-3 flex items-center justify-between text-[11px] text-zinc-400">
              <Link href="/#planos" className="hover:text-[#ff9000] underline">
                Ver planos mensais (desde R$ 14,90)
              </Link>
              <Link href="/#previas" className="hover:text-white">
                Prévias grátis ↓
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Hot Categories / Tags Bar */}
      <div className="border-b border-[#222222] bg-[#121212] px-3 sm:px-4 py-2 sm:py-3">
        <div className="mx-auto flex max-w-7xl items-center gap-2 sm:gap-3 overflow-hidden">
          <div className="flex shrink-0 items-center gap-1 text-[11px] sm:text-xs font-bold text-white uppercase tracking-wider">
            <Flame className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-[#ff9000] fill-[#ff9000]" />
            <span className="hidden xs:inline">Vídeos Quentes 🇧🇷</span>
            <span className="xs:hidden">Em Alta</span>
          </div>

          <div className="flex flex-1 items-center gap-1.5 sm:gap-2 overflow-x-auto scrollbar-none py-0.5">
            {HOT_TAGS.map((tag) => (
              <Link
                key={tag.name}
                href={`/catalog?category=${tag.slug}`}
                prefetch={false}
                className="shrink-0 rounded-full border border-[#2e2e2e] bg-[#1f1f1f] px-2.5 py-1 sm:px-3.5 sm:py-1 text-[11px] sm:text-xs font-medium text-zinc-300 transition hover:border-[#ff9000] hover:bg-[#282828] hover:text-[#ff9000]"
              >
                {tag.name}
              </Link>
            ))}
          </div>

          <Link
            href="/catalog"
            prefetch={false}
            className="shrink-0 rounded-full bg-[#242424] p-1 sm:p-1.5 text-zinc-400 hover:bg-[#333333] hover:text-white transition"
            title="Ver todos"
          >
            <ChevronRight className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
          </Link>
        </div>
      </div>

      {/* Express Pix Modal for R$ 7,90 Trial */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm">
          <div className="relative w-full max-w-md rounded-2xl border border-[#ff9000]/50 bg-[#111114] p-6 sm:p-7 shadow-2xl">
            <button
              type="button"
              onClick={() => {
                setModalOpen(false);
                setLoading(false);
              }}
              className="absolute top-4 right-4 cursor-pointer rounded-lg p-1.5 text-zinc-400 hover:bg-white/10 hover:text-white"
              aria-label="Fechar"
            >
              <X className="h-4 w-4" />
            </button>

            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#ff9000]/40 bg-[#ff9000]/10 px-3 py-0.5 text-[10px] font-black uppercase tracking-wider text-[#ff9000]">
              ⚡ Acesso Imediato • Passe 7 Dias
            </span>

            <h3 className="mt-3 text-xl font-black uppercase tracking-tight text-white">
              Desbloquear por R$ 7,90 no Pix
            </h3>
            <p className="mt-1 text-xs text-zinc-400">
              Informe apenas seu e-mail para liberar o vídeo completo e o acervo VIP na hora após o Pix.
            </p>

            <form onSubmit={handleTrialSubmit} className="mt-5 space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-zinc-300">
                  E-mail para receber o acesso VIP
                </label>
                <input
                  type="email"
                  required
                  autoFocus
                  placeholder="seuemail@exemplo.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-xl border border-[#2a2a2a] bg-black/70 px-4 py-3 text-sm text-white placeholder-zinc-500 outline-none focus:border-[#ff9000]"
                />
              </div>

              {error && (
                <p className="rounded-lg border border-rose-500/30 bg-rose-950/30 px-3 py-2 text-xs text-rose-300">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full cursor-pointer rounded-xl bg-[#ff9000] py-3.5 text-sm font-black uppercase tracking-wider text-black shadow-lg shadow-[#ff9000]/25 transition hover:bg-[#ffa31a] disabled:opacity-60"
              >
                {loading ? "Gerando Pix R$ 7,90..." : "Pagar R$ 7,90 com Pix Agora →"}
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
    </div>
  );
}
