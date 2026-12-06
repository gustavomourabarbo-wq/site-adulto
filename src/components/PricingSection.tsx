"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { Check, Crown, Lock, Sparkles, X } from "lucide-react";
import { TrafficJunkyPixel } from "@/components/TrafficJunkyPixel";
import {
  BillingCycle,
  formatBrlPrice,
  initiateCheckoutRequest,
  resolvePlanPriceCents,
} from "@/lib/payments/client-checkout";

export interface PlanItem {
  id: string;
  slug: string;
  name: string;
  description: string;
  monthlyPriceCents: number;
  annualPriceCents: number;
  currency: string;
  tierLevel: number;
  featuresJson: string;
}

export function PricingSection({
  plans,
  isAuthenticated,
}: {
  plans: PlanItem[];
  isAuthenticated: boolean;
}) {
  const [cycle, setCycle] = useState<BillingCycle>("MONTHLY");
  const [couponCode, setCouponCode] = useState("");
  const [loadingSlug, setLoadingSlug] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [expressPlanSlug, setExpressPlanSlug] = useState<string | null>(null);
  const [expressEmail, setExpressEmail] = useState("");
  const [expressError, setExpressError] = useState<string | null>(null);
  const [pendingPixel, setPendingPixel] = useState<{
    transactionId: string;
    amountCents: number;
    description: string;
  } | null>(null);
  const redirectUrlRef = useRef<string | null>(null);

  function formatPrice(planSlug: string, fallbackCents: number) {
    return formatBrlPrice(resolvePlanPriceCents(planSlug, cycle, fallbackCents));
  }

  async function runCheckout(planSlug: string, email?: string) {
    setError(null);
    setExpressError(null);
    setLoadingSlug(planSlug);
    const matchedPlan = plans.find((p) => p.slug === planSlug);
    const fallbackCents = matchedPlan
      ? cycle === "ANNUAL"
        ? matchedPlan.annualPriceCents
        : matchedPlan.monthlyPriceCents
      : 1490;

    const result = await initiateCheckoutRequest({
      planSlug,
      billingCycle: cycle,
      couponCode,
      email,
      fallbackCents,
      fallbackLabel: matchedPlan?.name,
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

    const msg = result.error || "Erro ao iniciar checkout.";
    if (expressPlanSlug) {
      setExpressError(msg);
    } else {
      setError(msg);
    }
    setLoadingSlug(null);
  }

  async function handleSubscribe(planSlug: string) {
    setError(null);
    if (!isAuthenticated) {
      setExpressError(null);
      setExpressPlanSlug(planSlug);
      return;
    }
    await runCheckout(planSlug);
  }

  async function handleExpressSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!expressPlanSlug) return;
    await runCheckout(expressPlanSlug, expressEmail);
  }

  const expressPlan = expressPlanSlug
    ? plans.find((p) => p.slug === expressPlanSlug)
    : null;
  const expressPriceText = expressPlan
    ? `${formatPrice(
        expressPlan.slug,
        cycle === "ANNUAL" ? expressPlan.annualPriceCents : expressPlan.monthlyPriceCents
      )} / ${cycle === "ANNUAL" ? "ano" : "mês"}`
    : "";

  return (
    <section id="planos" className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
      <div className="mb-10 text-center">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#ff9000]/40 bg-[#ff9000]/10 px-3.5 py-1 text-xs font-bold tracking-wider text-[#ff9000] uppercase">
          <Crown className="h-3.5 w-3.5 fill-[#ff9000]" />
          Acesso VIP • Liberação Imediata no Pix
        </span>
        <h2 className="mt-3 font-sans text-2xl sm:text-3xl font-black uppercase tracking-wider text-white">
          Acesso Total Sem Cortes e Sem Anúncios
        </h2>
        <p className="mx-auto mt-2 max-w-2xl text-xs sm:text-sm text-zinc-400">
          A partir de R$ 14,90/mês (menos de R$ 0,50 por dia) para desbloquear produções em 4K. Nome 100% neutro na fatura e no Pix.
        </p>

        <div className="mt-4 flex flex-wrap items-center justify-center gap-2 text-[11px] font-semibold text-zinc-300">
          <span className="rounded-lg border border-white/10 bg-[#141414] px-3 py-1.5">
            🔒 Fatura 100% discreta (S6XPay)
          </span>
          <span className="rounded-lg border border-white/10 bg-[#141414] px-3 py-1.5">
            ⚡ Acesso liberado em 10s
          </span>
          <span className="rounded-lg border border-white/10 bg-[#141414] px-3 py-1.5">
            ✓ Sem fidelidade ou multa
          </span>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <div className="inline-flex rounded-xl border border-[#262626] bg-[#141414] p-1">
            <button
              onClick={() => setCycle("MONTHLY")}
              className={`cursor-pointer rounded-lg px-4 py-1.5 text-xs font-bold transition uppercase tracking-wide ${
                cycle === "MONTHLY" ? "bg-[#ff9000] text-black shadow" : "text-zinc-400 hover:text-white"
              }`}
            >
              Mensal
            </button>
            <button
              onClick={() => setCycle("ANNUAL")}
              className={`cursor-pointer rounded-lg px-4 py-1.5 text-xs font-bold transition uppercase tracking-wide ${
                cycle === "ANNUAL" ? "bg-[#ff9000] text-black shadow" : "text-zinc-400 hover:text-white"
              }`}
            >
              Anual (Acesso 1 Ano)
            </button>
          </div>

          <input
            type="text"
            value={couponCode}
            onChange={(e) => setCouponCode(e.target.value)}
            placeholder="Cupom de desconto"
            className="w-44 rounded-xl border border-[#262626] bg-[#141414] px-3 py-2 text-xs text-zinc-200 placeholder-zinc-500 outline-none focus:border-[#ff9000]"
          />
        </div>
        {error && <p className="mt-3 text-sm text-rose-400">{error}</p>}
      </div>

      <div className="mb-8 rounded-2xl border border-[#ff9000]/50 bg-gradient-to-r from-[#261403] via-[#171108] to-[#111114] p-5 sm:p-6 shadow-xl">
        <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <span className="inline-block rounded bg-[#ff9000] px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-black">
              ⚡ OFERTA DE TESTE • MAIS BARATO QUE UM LANCHE
            </span>
            <h3 className="mt-2 text-lg sm:text-xl font-black uppercase tracking-tight text-white">
              Passe Teste VIP 7 Dias — R$ 7,90 no Pix
            </h3>
            <p className="mt-1 text-xs text-zinc-300">
              Quer experimentar antes de assinar o mensal? Libere 7 dias de acesso completo em 4K sem anúncios e sem renovação automática.
            </p>
          </div>
          <button
            type="button"
            onClick={() => handleSubscribe("trial7")}
            disabled={loadingSlug === "trial7"}
            className="w-full sm:w-auto shrink-0 cursor-pointer rounded-xl bg-[#ffe600] px-6 py-3 text-xs sm:text-sm font-black uppercase tracking-wider text-black shadow-lg transition hover:bg-[#fff04d] active:scale-95 disabled:opacity-60"
          >
            {loadingSlug === "trial7" ? "Gerando Pix..." : "Testar 7 Dias por R$ 7,90 →"}
          </button>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        {plans.filter((p) => p.slug !== "trial7").map((plan) => {
          const features: string[] = JSON.parse(plan.featuresJson || "[]");
          const rawPriceCents =
            cycle === "ANNUAL" ? plan.annualPriceCents : plan.monthlyPriceCents;
          const activePriceCents = resolvePlanPriceCents(plan.slug, cycle, rawPriceCents);
          const daysCount = cycle === "ANNUAL" ? 365 : 30;
          const perDayText = formatBrlPrice(Math.max(1, Math.round(activePriceCents / daysCount)));
          const anchorCents =
            cycle === "ANNUAL"
              ? activePriceCents * 1.4
              : plan.slug === "basic"
              ? 2990
              : plan.slug === "premium"
              ? 4990
              : 8990;
          const isHighlight = plan.slug === "premium";

          return (
            <div
              key={plan.id}
              className={`relative flex flex-col justify-between rounded-xl border p-6 transition ${
                isHighlight
                  ? "border-[#ff9000] bg-gradient-to-b from-[#221808] to-[#121212] shadow-2xl shadow-[#ff9000]/15"
                  : "border-[#222222] bg-[#121212] hover:border-[#333333]"
              }`}
            >
              {isHighlight && (
                <span className="absolute -top-3 right-6 inline-flex items-center gap-1 rounded-full bg-[#ff9000] px-3 py-0.5 text-[10px] font-black tracking-wider text-black uppercase shadow-md">
                  <Sparkles className="h-3 w-3 fill-black" />
                  MAIS ESCOLHIDO
                </span>
              )}

              <div>
                <h3 className="text-xl font-black uppercase tracking-wider text-white">{plan.name}</h3>
                <p className="mt-1 text-xs text-zinc-400">{plan.description}</p>

                <div className="mt-5">
                  <span className="text-xs text-zinc-500 line-through">
                    De {formatBrlPrice(Math.round(anchorCents))}
                  </span>
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-3xl font-bold text-white">
                      {formatPrice(plan.slug, rawPriceCents)}
                    </span>
                    <span className="text-xs text-zinc-400 font-semibold">
                      / {cycle === "ANNUAL" ? "ano" : "mês"}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] font-bold text-[#ff9000]">
                    Equivale a apenas {perDayText}/dia
                  </p>
                </div>

                <ul className="mt-5 space-y-3">
                  {features.map((feat, idx) => (
                    <li key={idx} className="flex items-start gap-2.5 text-xs text-zinc-300">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#ff9000]" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <button
                onClick={() => handleSubscribe(plan.slug)}
                disabled={loadingSlug === plan.slug}
                className={`mt-8 w-full cursor-pointer rounded-lg py-3 text-sm font-black uppercase tracking-wider transition disabled:opacity-60 ${
                  isHighlight
                    ? "bg-[#ff9000] text-black hover:bg-[#ffa31a] shadow-lg shadow-[#ff9000]/25"
                    : "border border-[#333333] bg-[#1a1a1a] text-white hover:border-[#ff9000] hover:text-[#ff9000]"
                }`}
              >
                {loadingSlug === plan.slug ? "Gerando Pix..." : `Liberar ${plan.name} via Pix →`}
              </button>
            </div>
          );
        })}
      </div>

      <div className="mt-8 grid gap-3 rounded-xl border border-white/10 bg-[#111114] p-4 text-xs sm:grid-cols-3">
        <div>
          <p className="font-bold text-white">Aparece nome adulto na fatura?</p>
          <p className="mt-1 text-zinc-400">
            Não. O pagamento aparece com identificação discreta da processadora S6XPay.
          </p>
        </div>
        <div>
          <p className="font-bold text-white">Libera na hora depois do Pix?</p>
          <p className="mt-1 text-zinc-400">
            Sim, o acesso é ativado automaticamente em segundos para o e-mail informado.
          </p>
        </div>
        <div>
          <p className="font-bold text-white">Tem fidelidade ou multa?</p>
          <p className="mt-1 text-zinc-400">
            Zero fidelidade. Você pode cancelar sua assinatura a qualquer momento com 1 clique.
          </p>
        </div>
      </div>
      {expressPlan && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm">
          <div className="relative w-full max-w-md rounded-2xl border border-[#ff9000]/50 bg-[#111114] p-6 sm:p-7 shadow-2xl">
            <button
              type="button"
              onClick={() => {
                setExpressPlanSlug(null);
                setLoadingSlug(null);
              }}
              className="absolute top-4 right-4 cursor-pointer rounded-lg p-1.5 text-zinc-400 hover:bg-white/10 hover:text-white"
              aria-label="Fechar"
            >
              <X className="h-4 w-4" />
            </button>

            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#ff9000]/40 bg-[#ff9000]/10 px-3 py-0.5 text-[10px] font-black uppercase tracking-wider text-[#ff9000]">
              Checkout Expresso • Pix em 1 Passo
            </span>

            <h3 className="mt-3 text-xl font-black uppercase tracking-tight text-white">
              Plano {expressPlan.name} — {expressPriceText}
            </h3>
            <p className="mt-1 text-xs text-zinc-400">
              Sem formulários longos. Informe só o e-mail para liberar seu acesso imediato após o Pix ou Cartão.
            </p>

            <form onSubmit={handleExpressSubmit} className="mt-5 space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-zinc-300">
                  Seu e-mail para liberar o acesso VIP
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
                disabled={loadingSlug === expressPlan.slug}
                className="w-full cursor-pointer rounded-xl bg-[#ff9000] py-3.5 text-sm font-black uppercase tracking-wider text-black shadow-lg shadow-[#ff9000]/25 transition hover:bg-[#ffa31a] disabled:opacity-60"
              >
                {loadingSlug === expressPlan.slug
                  ? "Gerando Pix..."
                  : "Pagar Agora via Pix / Cartão →"}
              </button>
            </form>

            <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3 text-[11px] text-zinc-400">
              <span className="inline-flex items-center gap-1">
                <Lock className="h-3 w-3 text-[#ff9000]" />
                Fatura 100% discreta
              </span>
              <Link
                href={`/login?plan=${encodeURIComponent(expressPlan.slug)}&cycle=${cycle}&next=/#planos`}
                className="font-semibold text-[#ff9000] hover:underline"
              >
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
    </section>
  );
}
