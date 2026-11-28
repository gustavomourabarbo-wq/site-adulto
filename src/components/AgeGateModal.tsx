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
        <div className="mb-5 flex items-center gap-3 text-rose-500">
          <ShieldAlert className="h-7 w-7" />
          <span className="text-xs font-semibold tracking-[0.25em] uppercase">
            Mandatory 18+ Verification
          </span>
        </div>
        <h2 className="mb-3 font-serif text-3xl font-semibold text-white">
          Adults-Only Exclusive Content
        </h2>
        <p className="mb-6 text-sm leading-relaxed text-zinc-400">
          <strong className="text-zinc-200">NOIRVÉ</strong> contains sexually explicit
          material intended strictly for adults aged <strong>18 years or older</strong>{" "}
          (or the age of majority in your jurisdiction). All performers depicted have
          verified age documentation and written consent on file.
        </p>
        <div className="flex flex-col gap-3 sm:flex-row">
          <button
            onClick={handleConfirm}
            disabled={loading}
            className="flex-1 cursor-pointer rounded-xl bg-gradient-to-r from-rose-600 to-purple-700 px-5 py-3 text-sm font-semibold text-white transition hover:brightness-110 disabled:opacity-60"
          >
            {loading ? "Confirming..." : "I am 18 or older — Enter"}
          </button>
          <button
            onClick={handleDecline}
            className="cursor-pointer rounded-xl border border-white/10 bg-white/5 px-5 py-3 text-sm font-medium text-zinc-300 transition hover:bg-white/10"
          >
            Exit
          </button>
        </div>
      </div>
    </div>
  );
}
