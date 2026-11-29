"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ShieldAlert } from "lucide-react";

function SandboxCheckoutInner() {
  const params = useSearchParams();
  const router = useRouter();
  const subscriptionId = params.get("subscriptionId") || "";
  const plan = params.get("plan") || "";
  const cycle = params.get("cycle") || "MONTHLY";
  const amountCents = params.get("amountCents") || "1990";
  const currency = params.get("currency") || "USD";

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function triggerSignedWebhook() {
    setLoading(true);
    setError(null);
    const res = await fetch("/api/checkout/sandbox-confirm", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ subscriptionId, amountCents: Number(amountCents), currency }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Falha ao processar webhook.");
      setLoading(false);
      return;
    }
    router.push("/account?checkout=success");
    router.refresh();
  }

  return (
    <div className="mx-auto max-w-lg px-4 py-16">
      <div className="rounded-2xl border border-amber-500/40 bg-[#141210] p-8">
        <div className="flex items-center gap-2 text-amber-400">
          <ShieldAlert className="h-5 w-5" />
          <span className="text-xs font-semibold uppercase">
            Checkout Sandbox (Desenvolvimento)
          </span>
        </div>
        <h1 className="mt-3 font-serif text-2xl font-semibold text-white">
          Confirmação via Webhook Assinado
        </h1>
        <p className="mt-2 text-xs leading-relaxed text-zinc-300">
          Em produção, esta etapa ocorre no ambiente hospedado da <strong>CCBill</strong>,{" "}
          <strong>Segpay</strong> ou <strong>Verotel</strong>. Nenhum dado de cartão é
          armazenado no nosso servidor.
        </p>

        <div className="mt-5 space-y-1.5 rounded-xl border border-white/10 bg-black/40 p-4 text-xs text-zinc-300">
          <p>Assinatura ID: {subscriptionId}</p>
          <p>Plano: {plan.toUpperCase()} ({cycle})</p>
          <p>Valor: {currency} {(Number(amountCents) / 100).toFixed(2)}</p>
        </div>

        {error && <p className="mt-3 text-xs text-rose-400">{error}</p>}

        <button
          onClick={triggerSignedWebhook}
          disabled={loading || !subscriptionId}
          className="mt-6 w-full cursor-pointer rounded-xl bg-gradient-to-r from-rose-600 to-purple-700 py-3 text-sm font-semibold text-white disabled:opacity-50"
        >
          {loading ? "Validando HMAC..." : "Disparar Webhook Assinado (Ativar Plano)"}
        </button>
      </div>
    </div>
  );
}

export default function SandboxCheckoutPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-sm text-zinc-400">Carregando...</div>}>
      <SandboxCheckoutInner />
    </Suspense>
  );
}
