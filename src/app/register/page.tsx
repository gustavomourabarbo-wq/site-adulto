"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Lock, ShieldCheck } from "lucide-react";
import { TrafficJunkyPixel } from "@/components/TrafficJunkyPixel";
import {
  SelectedPlanFromQuery,
  initiateCheckoutRequest,
  parseSelectedPlanFromQuery,
  resolveSafeNextPath,
} from "@/lib/payments/client-checkout";

export default function RegisterPage() {
  const router = useRouter();
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [ageConfirmed, setAgeConfirmed] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<SelectedPlanFromQuery | null>(null);
  const [loginHref, setLoginHref] = useState("/login");
  const [pendingPixel, setPendingPixel] = useState<{
    transactionId: string;
    amountCents: number;
    description: string;
  } | null>(null);
  const redirectUrlRef = useRef<string | null>(null);

  useEffect(() => {
    const parsed = parseSelectedPlanFromQuery(window.location.search);
    setSelectedPlan(parsed);
    const qs = new URLSearchParams(window.location.search).toString();
    if (qs) {
      setLoginHref(`/login?${qs}`);
    }
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    let redirectingToGateway = false;

    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ displayName, email, password, ageConfirmed }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Não foi possível criar sua conta.");
        return;
      }

      if (selectedPlan) {
        const checkout = await initiateCheckoutRequest({
          planSlug: selectedPlan.slug,
          billingCycle: selectedPlan.cycle,
          fallbackLabel: selectedPlan.label,
        });

        if (
          checkout.ok &&
          checkout.checkoutUrl &&
          checkout.transactionId &&
          typeof checkout.amountCents === "number" &&
          checkout.description
        ) {
          redirectingToGateway = true;
          redirectUrlRef.current = checkout.checkoutUrl;
          setPendingPixel({
            transactionId: checkout.transactionId,
            amountCents: checkout.amountCents,
            description: checkout.description,
          });
          return;
        }
      }

      const nextPath = new URLSearchParams(window.location.search).get("next");
      router.push(resolveSafeNextPath(nextPath, "/account"));
      router.refresh();
    } finally {
      if (!redirectingToGateway) {
        setLoading(false);
      }
    }
  }

  return (
    <div className="mx-auto flex max-w-md flex-col justify-center px-4 py-14">
      <div className="rounded-2xl border border-[#262626] bg-[#111111] p-7 sm:p-8 shadow-2xl">
        {selectedPlan ? (
          <div className="mb-5 rounded-xl border border-[#ff9000]/40 bg-[#ff9000]/10 px-4 py-3">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#ff9000]">
              Passo 1 de 2 • Plano {selectedPlan.label} selecionado
            </p>
            <p className="mt-0.5 text-sm font-bold text-white">
              {selectedPlan.priceText} • Pix ou Cartão
            </p>
          </div>
        ) : null}

        <h1 className="font-sans text-2xl sm:text-3xl font-black uppercase tracking-tight text-white">
          {selectedPlan ? "Finalize seu Acesso VIP" : "Criar Conta 18+"}
        </h1>
        <p className="mt-1.5 text-xs text-zinc-400">
          {selectedPlan
            ? "Crie seu login em segundos para liberar o pagamento discreto."
            : "Cadastre-se gratuitamente para acessar vídeos liberados ou assinar um plano."}
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-zinc-300">
              Nome ou apelido
            </label>
            <input
              type="text"
              required
              minLength={2}
              placeholder="Como quer ser chamado"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full rounded-xl border border-[#2a2a2a] bg-black/60 px-4 py-2.5 text-sm text-white placeholder-zinc-500 outline-none focus:border-[#ff9000]"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-zinc-300">E-mail</label>
            <input
              type="email"
              required
              placeholder="seuemail@exemplo.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-xl border border-[#2a2a2a] bg-black/60 px-4 py-2.5 text-sm text-white placeholder-zinc-500 outline-none focus:border-[#ff9000]"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-zinc-300">
              Senha (mín. 8 caracteres)
            </label>
            <input
              type="password"
              required
              minLength={8}
              placeholder="Crie uma senha com 8+ caracteres"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-xl border border-[#2a2a2a] bg-black/60 px-4 py-2.5 text-sm text-white placeholder-zinc-500 outline-none focus:border-[#ff9000]"
            />
          </div>

          <label className="flex items-start gap-2.5 text-xs text-zinc-300 cursor-pointer">
            <input
              type="checkbox"
              checked={ageConfirmed}
              onChange={(e) => setAgeConfirmed(e.target.checked)}
              className="mt-0.5 accent-[#ff9000]"
            />
            <span>
              Confirmo que tenho <strong>18 anos ou mais</strong> e concordo com os{" "}
              <Link href="/legal/terms" className="text-[#ff9000] underline">
                Termos de Uso
              </Link>{" "}
              e a{" "}
              <Link href="/legal/privacy" className="text-[#ff9000] underline">
                Política de Privacidade
              </Link>
              .
            </span>
          </label>

          {error && <p className="text-xs font-medium text-rose-400">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="w-full cursor-pointer rounded-xl bg-[#ff9000] py-3.5 text-sm font-black uppercase tracking-wider text-black shadow-lg shadow-[#ff9000]/20 transition hover:bg-[#ffa31a] disabled:opacity-60"
          >
            {loading
              ? selectedPlan
                ? "Abrindo Pagamento..."
                : "Criando conta..."
              : selectedPlan
              ? "Continuar para Pagamento"
              : "Criar Conta Grátis"}
          </button>

          <div className="flex items-center justify-center gap-4 pt-1 text-[11px] text-zinc-400">
            <span className="inline-flex items-center gap-1">
              <Lock className="h-3 w-3 text-[#ff9000]" /> Ambiente seguro
            </span>
            <span className="inline-flex items-center gap-1">
              <ShieldCheck className="h-3 w-3 text-[#ff9000]" /> Cobrança 100% discreta
            </span>
          </div>
        </form>

        <p className="mt-6 text-center text-xs text-zinc-400">
          Já tem uma conta?{" "}
          <Link href={loginHref} className="font-semibold text-[#ff9000] hover:underline">
            Entrar agora
          </Link>
        </p>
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
    </div>
  );
}
