"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { TrafficJunkyPixel } from "@/components/TrafficJunkyPixel";

interface AccountProps {
  user: {
    id: string;
    email: string;
    displayName: string;
    role: string;
    effectiveTier: string;
    emailVerifiedAt: string | null;
    activeSubscription: {
      id: string;
      planName: string;
      billingCycle: string;
      status: string;
      cancelAtPeriodEnd: boolean;
      currentPeriodEnd: string | null;
    } | null;
  };
  payments: Array<{
    id: string;
    amountCents: number;
    currency: string;
    status: string;
    gatewayProvider: string;
    planName: string | null;
    billingCycle: string | null;
    createdAt: string;
    paidAt: string | null;
  }>;
  history: Array<{
    videoSlug: string;
    videoTitle: string;
    watchedAt: string;
  }>;
}

const RECENT_PAYMENT_WINDOW_MS = 60 * 60 * 1000;

export function AccountClient({ user, payments, history }: AccountProps) {
  const router = useRouter();
  const [msg, setMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [conversionPayment, setConversionPayment] = useState<
    AccountProps["payments"][number] | null
  >(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const checkoutParam = params.get("checkout");
    const isCheckoutReturn =
      checkoutParam === "pending" || checkoutParam === "success";
    const now = Date.now();

    const candidate = payments.find((p) => {
      const eventTime = new Date(p.paidAt || p.createdAt).getTime();
      const isRecent = now - eventTime <= RECENT_PAYMENT_WINDOW_MS;
      if (!isRecent) return false;
      if (p.status === "PAID") return true;
      return isCheckoutReturn && p.status === "PENDING";
    });

    setConversionPayment(candidate ?? null);
  }, [payments]);

  async function handleCancelSub() {
    if (!confirm("Deseja cancelar a renovação automática da sua assinatura?")) return;
    setLoading(true);
    const res = await fetch("/api/subscriptions/cancel", { method: "POST" });
    const data = await res.json();
    setMsg(data.message || data.error);
    setLoading(false);
    router.refresh();
  }

  async function handleDeleteAccount() {
    if (
      !confirm(
        "ATENÇÃO (LGPD): Esta ação anonimizará seus dados e encerrará sua conta permanentemente. Continuar?"
      )
    )
      return;
    setLoading(true);
    const res = await fetch("/api/account", { method: "DELETE" });
    if (res.ok) {
      router.push("/");
      router.refresh();
    } else {
      setLoading(false);
      setMsg("Erro ao excluir conta.");
    }
  }

  return (
    <div className="mx-auto max-w-5xl space-y-8 px-4 py-12 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-6">
        <div>
          <h1 className="font-serif text-3xl font-semibold text-white">
            Olá, {user.displayName}
          </h1>
          <p className="mt-1 text-xs text-zinc-400">
            {user.email} • Nível de acesso:{" "}
            <strong className="text-rose-400">{user.effectiveTier}</strong>
          </p>
        </div>
        {user.role === "ADMIN" && (
          <Link
            href="/admin"
            className="rounded-xl bg-purple-700 px-4 py-2 text-xs font-semibold text-white"
          >
            Abrir Painel Administrativo
          </Link>
        )}
      </div>

      {msg && (
        <div className="rounded-xl border border-rose-500/30 bg-rose-950/30 p-3 text-xs text-rose-200">
          {msg}
        </div>
      )}

      {/* Subscription */}
      <div className="rounded-2xl border border-white/10 bg-[#111116] p-6">
        <h2 className="text-base font-semibold text-white">Assinatura Atual</h2>
        {user.activeSubscription ? (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
            <div className="text-xs text-zinc-300">
              <p>
                Plano: <strong>{user.activeSubscription.planName}</strong> (
                {user.activeSubscription.billingCycle})
              </p>
              <p className="mt-1 text-zinc-400">
                Status: {user.activeSubscription.status}
                {user.activeSubscription.cancelAtPeriodEnd
                  ? " (Renovação cancelada)"
                  : ""}
              </p>
            </div>
            {!user.activeSubscription.cancelAtPeriodEnd && (
              <button
                onClick={handleCancelSub}
                disabled={loading}
                className="cursor-pointer rounded-xl border border-rose-500/40 px-4 py-2 text-xs font-semibold text-rose-300 hover:bg-rose-950/40"
              >
                Cancelar Renovação
              </button>
            )}
          </div>
        ) : (
          <div className="mt-3 flex items-center justify-between">
            <p className="text-xs text-zinc-400">
              Você está no plano gratuito. Assine para desbloquear o catálogo 4K.
            </p>
            <Link
              href="/#planos"
              className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white"
            >
              Ver Planos
            </Link>
          </div>
        )}
      </div>

      {/* Watch History */}
      <div className="rounded-2xl border border-white/10 bg-[#111116] p-6">
        <h2 className="text-base font-semibold text-white">Histórico de Visualização</h2>
        {history.length === 0 ? (
          <p className="mt-3 text-xs text-zinc-500">Nenhum vídeo assistido ainda.</p>
        ) : (
          <ul className="mt-4 divide-y divide-white/5">
            {history.map((h) => (
              <li key={h.videoSlug} className="flex items-center justify-between py-2.5 text-xs">
                <Link href={`/watch/${h.videoSlug}`} className="text-zinc-200 hover:text-rose-400">
                  {h.videoTitle}
                </Link>
                <span className="text-zinc-500">
                  {new Date(h.watchedAt).toLocaleDateString("pt-BR")}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Payments */}
      <div className="rounded-2xl border border-white/10 bg-[#111116] p-6">
        <h2 className="text-base font-semibold text-white">Histórico de Pagamentos</h2>
        {payments.length === 0 ? (
          <p className="mt-3 text-xs text-zinc-500">Nenhum pagamento registrado.</p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs text-zinc-300">
              <thead className="border-b border-white/10 text-zinc-500">
                <tr>
                  <th className="py-2">Data</th>
                  <th className="py-2">Gateway</th>
                  <th className="py-2">Valor</th>
                  <th className="py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {payments.map((p) => (
                  <tr key={p.id}>
                    <td className="py-2">
                      {new Date(p.createdAt).toLocaleDateString("pt-BR")}
                    </td>
                    <td className="py-2 uppercase">{p.gatewayProvider}</td>
                    <td className="py-2">
                      {p.currency} {(p.amountCents / 100).toFixed(2)}
                    </td>
                    <td className="py-2">{p.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* LGPD Delete */}
      <div className="rounded-2xl border border-rose-900/40 bg-[#140c10] p-6">
        <h2 className="text-sm font-semibold text-rose-300">Exclusão de Conta (LGPD)</h2>
        <p className="mt-1 text-xs text-zinc-400">
          Você pode solicitar a exclusão e anonimização imediata dos seus dados pessoais.
        </p>
        <button
          onClick={handleDeleteAccount}
          disabled={loading}
          className="mt-4 cursor-pointer rounded-xl border border-rose-600/50 bg-rose-950/50 px-4 py-2 text-xs font-semibold text-rose-200 hover:bg-rose-900/60"
        >
          Excluir Minha Conta Permanentemente
        </button>
      </div>

      {conversionPayment && (
        <TrafficJunkyPixel
          transactionId={conversionPayment.id}
          amountCents={conversionPayment.amountCents}
          description={`NOIRVE ${conversionPayment.planName || "VIP"} - ${
            conversionPayment.billingCycle === "ANNUAL" ? "Anual" : "Mensal"
          }`}
        />
      )}
    </div>
  );
}
