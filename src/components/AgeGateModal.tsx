"use client";

import { useState } from "react";
import { ShieldAlert } from "lucide-react";

export function AgeGateModal({ initialVerified }: { initialVerified: boolean }) {
  const [verified, setVerified] = useState(initialVerified);
  const [loading, setLoading] = useState(false);

  if (verified) return null;

  async function handleConfirm() {
    setLoading(true);
    try {
      await fetch("/api/age-verify", { method: "POST" });
      setVerified(true);
    } finally {
      setLoading(false);
    }
  }

  function handleDecline() {
    window.location.href = "https://www.google.com";
  }

  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-[#ff9000]/30 bg-[#0d0d12]/95 px-4 py-3 shadow-2xl backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 sm:flex-row">
        <div className="flex items-center gap-2.5 text-xs text-zinc-300">
          <ShieldAlert className="h-4 w-4 shrink-0 text-[#ff9000]" />
          <span>
            <strong className="text-white">Conteúdo 18+:</strong> Ao navegar no{" "}
            <strong className="text-white">NOIRVÉ</strong>, você confirma ser maior de 18 anos.
          </span>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <button
            onClick={handleConfirm}
            disabled={loading}
            className="cursor-pointer rounded-lg bg-[#ff9000] px-4 py-1.5 text-xs font-black uppercase tracking-wider text-black transition hover:bg-[#ffa31a] disabled:opacity-60"
          >
            {loading ? "Confirmando..." : "Tenho 18+ • Continuar"}
          </button>
          <button
            onClick={handleDecline}
            className="cursor-pointer rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium text-zinc-400 transition hover:bg-white/10 hover:text-white"
          >
            Sair
          </button>
        </div>
      </div>
    </div>
  );
}
