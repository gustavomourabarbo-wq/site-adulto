"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Crown, Sparkles } from "lucide-react";
import { TrafficJunkyPixel } from "@/components/TrafficJunkyPixel";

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
  const router = useRouter();
  const [cycle, setCycle] = useState<"MONTHLY" | "ANNUAL">("MONTHLY");
  const [couponCode, setCouponCode] = useState("");
  const [loadingSlug, setLoadingSlug] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pendingPixel, setPendingPixel] = useState<{
    transactionId: string;
    amountCents: number;
    description: string;
  } | null>(null);
  const redirectUrlRef = useRef<string | null>(null);

  // Preços oficiais garantidos em BRL (R$)
  const fixedPrices: Record<string, { monthly: number; annual: number }> = {
    basic: { monthly: 2990, annual: 29090 },
    premium: { monthly: 4990, annual: 49090 },
    vip: { monthly: 8990, annual: 89090 },
  };

  function resolvePlanCents(planSlug: string, fallbackCents: number) {
    const config = fixedPrices[planSlug.toLowerCase()];
    if (!config) return fallbackCents;
    return cycle === "ANNUAL" ? config.annual : config.monthly;
  }

  function formatPrice(planSlug: string, fallbackCents: number) {
    const cents = resolvePlanCents(planSlug, fallbackCents);
    const value = (cents / 100).toFixed(2).replace(".", ",");
    return `R$ ${value}`;
  }

  function startTrackedRedirect(
    checkoutUrl: string,
    transactionId: string,
    amountCents: number,
    planLabel: string
  ) {
    redirectUrlRef.current = checkoutUrl;
    const cycleLabel = cycle === "ANNUAL" ? "Anual" : "Mensal";
    setPendingPixel({
      transactionId,
      amountCents,
      description: `NOIRVE ${planLabel} - ${cycleLabel}`,
    });
  }

  function createClientFallbackTxId() {
    return typeof crypto !== "undefined" && crypto.randomUUID
      ? crypto.randomUUID()
      : `chk_${Date.now()}`;
  }

  function redirectWithFallback(
    fallbackUrl: string,
    amountCents: number,
    planLabel: string
  ) {
    startTrackedRedirect(fallbackUrl, createClientFallbackTxId(), amountCents, planLabel);
  }

  const s6xpayUrls: Record<string, string> = {
    basic_MONTHLY: "https://pay.s6xpay.com/4Zt1S6AD-0H3HBGDY",
    premium_MONTHLY: "https://pay.s6xpay.com/tGL26wlz-NRWIDDVM",
    vip_MONTHLY: "https://pay.s6xpay.com/krJH2sOl-RP37ITAV",
    basic_ANNUAL: "https://pay.s6xpay.com/FwHS7FXZ-IQWZZTCK",
    premium_ANNUAL: "https://pay.s6xpay.com/gRqlaxUT-TJTRA4US",
    vip_ANNUAL: "https://pay.s6xpay.com/l1kHhvvF-OJFYQBY4",
  };

  async function handleSubscribe(planSlug: string) {
    setError(null);
    if (!isAuthenticated) {
      router.push(`/register?next=/#planos`);
      return;
    }

    setLoadingSlug(planSlug);
    const matchedPlan = plans.find((p) => p.slug === planSlug);
    const fallbackPlanLabel = matchedPlan?.name || planSlug.toUpperCase();
    const fallbackPlanCents = resolvePlanCents(
      planSlug,
      matchedPlan
        ? cycle === "ANNUAL"
          ? matchedPlan.annualPriceCents
          : matchedPlan.monthlyPriceCents
        : 2990
    );
    const fallbackKey = `${planSlug.toLowerCase()}_${cycle}`;
    const fallbackUrl = s6xpayUrls[fallbackKey] || s6xpayUrls.premium_MONTHLY;
    let redirecting = false;

    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          planSlug,
          billingCycle: cycle,
          currency: "BRL",
          couponCode: couponCode.trim() || undefined,
        }),
      });

      const data = await res.json().catch(() => ({}));

      if (res.ok && data.checkoutUrl) {
        redirecting = true;
        const txId = data.paymentId || data.subscriptionId || createClientFallbackTxId();
        const amountCents =
          typeof data.amountCents === "number" ? data.amountCents : fallbackPlanCents;
        const planLabel = String(data.planName || fallbackPlanLabel);
        startTrackedRedirect(data.checkoutUrl, txId, amountCents, planLabel);
        return;
      }

      // Se a API retornar erro mas tivermos a URL direta do gateway, redireciona para não bloquear o cliente
      if (fallbackUrl) {
        redirecting = true;
        redirectWithFallback(fallbackUrl, fallbackPlanCents, fallbackPlanLabel);
        return;
      }

      setError(data.error || "Erro ao iniciar checkout.");
    } catch {
      // Fallback de segurança direto para o checkout da S6XPay
      if (fallbackUrl) {
        redirecting = true;
        redirectWithFallback(fallbackUrl, fallbackPlanCents, fallbackPlanLabel);
      } else {
        setError("Falha de conexão ao iniciar assinatura.");
      }
    } finally {
      if (!redirecting) {
        setLoadingSlug(null);
      }
    }
  }

  return (
    <section id="planos" className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
      <div className="mb-10 text-center">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#ff9000]/40 bg-[#ff9000]/10 px-3.5 py-1 text-xs font-bold tracking-wider text-[#ff9000] uppercase">
          <Crown className="h-3.5 w-3.5 fill-[#ff9000]" />
          Planos de Acesso VIP
        </span>
        <h2 className="mt-3 font-sans text-2xl sm:text-3xl font-black uppercase tracking-wider text-white">
          Acesso Total Ilimitado em 4K
        </h2>
        <p className="mx-auto mt-2 max-w-2xl text-xs sm:text-sm text-zinc-400">
          Pagamento 100% discreto via Pix instantâneo ou Cartão de Crédito. Desbloqueie todo o catálogo sem anúncios.
        </p>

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

      <div className="grid gap-6 md:grid-cols-3">
        {plans.map((plan) => {
          const features: string[] = JSON.parse(plan.featuresJson || "[]");
          const rawPriceCents =
            cycle === "ANNUAL" ? plan.annualPriceCents : plan.monthlyPriceCents;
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
                  MAIS POPULAR
                </span>
              )}

              <div>
                <h3 className="text-xl font-black uppercase tracking-wider text-white">{plan.name}</h3>
                <p className="mt-1 text-xs text-zinc-400">{plan.description}</p>

                <div className="mt-6 flex items-baseline gap-1.5">
                  <span className="text-3xl font-bold text-white">
                    {formatPrice(plan.slug, rawPriceCents)}
                  </span>
                  <span className="text-xs text-zinc-400 font-semibold">
                    / {cycle === "ANNUAL" ? "ano" : "mês"}
                  </span>
                </div>

                <ul className="mt-6 space-y-3">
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
                {loadingSlug === plan.slug ? "Processando..." : `Assinar ${plan.name}`}
              </button>
            </div>
          );
        })}
      </div>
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
