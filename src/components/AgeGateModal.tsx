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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4 backdrop-blur-xl">
      <div className="w-full max-w-lg rounded-2xl border border-rose-900/50 bg-[#101016] p-8 shadow-2xl shadow-rose-950/30">
        <div className="mb-5 flex items-center gap-3 text-[#ff9000]">
          <ShieldAlert className="h-7 w-7" />
          <span className="text-xs font-semibold tracking-[0.25em] uppercase">
            Verificação Obrigatória 18+
          </span>
        </div>
        <h2 className="mb-3 font-serif text-3xl font-semibold text-white">
          Conteúdo Exclusivo para Adultos
        </h2>
        <p className="mb-6 text-sm leading-relaxed text-zinc-400">
          O <strong className="text-zinc-200">NOIRVÉ</strong> contém produções adultas explícitas
          destinadas exclusivamente a pessoas com <strong>18 anos ou mais</strong>{" "}
          (ou a maioridade legal em sua jurisdição). Todos os modelos e artistas retratados possuem
          documentação e consentimento verificados e arquivados.
        </p>
        <div className="flex flex-col gap-3 sm:flex-row">
          <button
            onClick={handleConfirm}
            disabled={loading}
            className="flex-1 cursor-pointer rounded-xl bg-[#ff9000] px-5 py-3 text-sm font-black uppercase tracking-wider text-black transition hover:bg-[#ffa31a] disabled:opacity-60"
          >
            {loading ? "Confirmando..." : "Tenho 18 anos ou mais — Entrar"}
          </button>
          <button
            onClick={handleDecline}
            className="cursor-pointer rounded-xl border border-white/10 bg-white/5 px-5 py-3 text-sm font-medium text-zinc-300 transition hover:bg-white/10"
          >
            Sair
          </button>
        </div>
      </div>
    </div>
  );
}
