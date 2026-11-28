"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Crown, Sparkles } from "lucide-react";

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
  const [currency, setCurrency] = useState<"USD" | "EUR" | "BRL">("USD");
  const [couponCode, setCouponCode] = useState("");
  const [loadingSlug, setLoadingSlug] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const fxRate: Record<"USD" | "EUR" | "BRL", { symbol: string; rate: number }> = {
    USD: { symbol: "US$", rate: 1 },
    EUR: { symbol: "€", rate: 0.92 },
    BRL: { symbol: "R$", rate: 5.75 },
  };

  function formatPrice(cents: number) {
    const { symbol, rate } = fxRate[currency];
    const value = ((cents / 100) * rate).toFixed(2).replace(".", ",");
    return `${symbol} ${value}`;
  }

  async function handleSubscribe(planSlug: string) {
    setError(null);
    if (!isAuthenticated) {
      router.push(`/register?next=/#planos`);
      return;
    }

    setLoadingSlug(planSlug);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          planSlug,
          billingCycle: cycle,
          currency,
          couponCode: couponCode.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Erro ao iniciar checkout.");
        return;
      }
      window.location.href = data.checkoutUrl;
    } catch {
      setError("Falha de conexão ao iniciar assinatura.");
    } finally {
      setLoadingSlug(null);
    }
  }

  return (
    <section id="planos" className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
      <div className="mb-10 text-center">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-500/30 bg-rose-500/10 px-3 py-1 text-xs font-semibold tracking-wider text-rose-300 uppercase">
          <Crown className="h-3.5 w-3.5" />
          Global Memberships
        </span>
        <h2 className="mt-4 font-serif text-3xl font-semibold text-white sm:text-4xl">
          Choose Your Noirvé Experience
        </h2>
        <p className="mx-auto mt-2 max-w-2xl text-sm text-zinc-400">
          Discreet international billing in USD, EUR, or BRL. Cancel anytime from your
          account dashboard.
        </p>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-4">
          <div className="inline-flex rounded-xl border border-white/10 bg-[#111116] p-1">
            <button
              onClick={() => setCycle("MONTHLY")}
              className={`cursor-pointer rounded-lg px-4 py-1.5 text-xs font-semibold transition ${
                cycle === "MONTHLY" ? "bg-rose-600 text-white" : "text-zinc-400 hover:text-white"
              }`}
            >
              Monthly
            </button>
            <button
              onClick={() => setCycle("ANNUAL")}
              className={`cursor-pointer rounded-lg px-4 py-1.5 text-xs font-semibold transition ${
                cycle === "ANNUAL" ? "bg-rose-600 text-white" : "text-zinc-400 hover:text-white"
              }`}
            >
              Annual (2 months free)
            </button>
          </div>

          <select
            value={currency}
            onChange={(e) => setCurrency(e.target.value as "USD" | "EUR" | "BRL")}
            aria-label="Currency"
            className="rounded-xl border border-white/10 bg-[#111116] px-3 py-2 text-xs text-zinc-200 outline-none"
          >
            <option value="USD">USD (US Dollar)</option>
            <option value="EUR">EUR (Euro)</option>
            <option value="BRL">BRL (Brazilian Real)</option>
          </select>

          <input
            type="text"
            value={couponCode}
            onChange={(e) => setCouponCode(e.target.value)}
            placeholder="Promo code (e.g. NOIRVE20)"
            className="w-48 rounded-xl border border-white/10 bg-[#111116] px-3 py-2 text-xs text-zinc-200 placeholder-zinc-500 outline-none focus:border-rose-500"
          />
        </div>
        {error && <p className="mt-3 text-sm text-rose-400">{error}</p>}
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        {plans.map((plan) => {
          const features: string[] = JSON.parse(plan.featuresJson || "[]");
          const priceCents =
            cycle === "ANNUAL" ? plan.annualPriceCents : plan.monthlyPriceCents;
          const isHighlight = plan.slug === "premium";

          return (
            <div
              key={plan.id}
              className={`relative flex flex-col justify-between rounded-2xl border p-7 transition ${
                isHighlight
                  ? "border-rose-500/60 bg-gradient-to-b from-[#1a1018] to-[#111116] shadow-2xl shadow-rose-950/30"
                  : "border-white/10 bg-[#111116]"
              }`}
            >
              {isHighlight && (
                <span className="absolute -top-3 right-6 inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-rose-600 to-purple-600 px-3 py-0.5 text-[10px] font-bold tracking-wider text-white uppercase">
                  <Sparkles className="h-3 w-3" />
                  Most Popular
                </span>
              )}

              <div>
                <h3 className="text-lg font-bold tracking-wider text-white">{plan.name}</h3>
                <p className="mt-1.5 text-xs text-zinc-400">{plan.description}</p>

                <div className="mt-6 flex items-baseline gap-1.5">
                  <span className="text-3xl font-bold text-white">
                    {formatPrice(priceCents)}
                  </span>
                  <span className="text-xs text-zinc-400">
                    / {cycle === "ANNUAL" ? "year" : "month"}
                  </span>
                </div>

                <ul className="mt-6 space-y-3">
                  {features.map((feat, idx) => (
                    <li key={idx} className="flex items-start gap-2.5 text-xs text-zinc-300">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-rose-500" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <button
                onClick={() => handleSubscribe(plan.slug)}
                disabled={loadingSlug === plan.slug}
                className={`mt-8 w-full cursor-pointer rounded-xl py-3 text-sm font-semibold transition disabled:opacity-60 ${
                  isHighlight
                    ? "bg-gradient-to-r from-rose-600 to-purple-700 text-white hover:brightness-110"
                    : "border border-white/15 bg-white/5 text-white hover:bg-white/10"
                }`}
              >
                {loadingSlug === plan.slug ? "Redirecting..." : `Subscribe ${plan.name}`}
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
}
