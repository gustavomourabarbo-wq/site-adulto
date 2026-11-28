"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";

function ReportFormInner() {
  const params = useSearchParams();
  const [videoId, setVideoId] = useState(params.get("videoId") || "");
  const [reporterEmail, setReporterEmail] = useState("");
  const [reason, setReason] = useState("COPYRIGHT");
  const [details, setDetails] = useState("");
  const [msg, setMsg] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/reports", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ videoId, reporterEmail, reason, details }),
    });
    const data = await res.json();
    setMsg(
      res.ok
        ? `Denúncia registrada (Protocolo: ${data.reportId}). Nossa equipe analisará com prioridade.`
        : data.error
    );
  }

  return (
    <div className="mx-auto max-w-lg px-4 py-12">
      <div className="rounded-2xl border border-white/10 bg-[#111116] p-8">
        <h1 className="font-serif text-2xl font-semibold text-white">
          Canal de Denúncia &amp; Remoção (DMCA / 2257)
        </h1>
        <form onSubmit={handleSubmit} className="mt-6 space-y-4 text-xs">
          <input
            type="text"
            required
            placeholder="ID do Vídeo"
            value={videoId}
            onChange={(e) => setVideoId(e.target.value)}
            className="w-full rounded-xl border border-white/10 bg-black/40 px-4 py-2.5 text-white"
          />
          <input
            type="email"
            required
            placeholder="Seu e-mail para retorno"
            value={reporterEmail}
            onChange={(e) => setReporterEmail(e.target.value)}
            className="w-full rounded-xl border border-white/10 bg-black/40 px-4 py-2.5 text-white"
          />
          <select
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            className="w-full rounded-xl border border-white/10 bg-black/40 px-4 py-2.5 text-white"
          >
            <option value="COPYRIGHT">Violação de Direitos Autorais (DMCA)</option>
            <option value="NON_CONSENSUAL">Conteúdo Não Consensual</option>
            <option value="UNDERAGE_CONCERN">Suspeita de Menoridade (Prioridade Máxima)</option>
            <option value="ILLEGAL">Conteúdo Ilegal</option>
            <option value="OTHER">Outro</option>
          </select>
          <textarea
            required
            minLength={10}
            rows={4}
            placeholder="Descreva os detalhes da solicitação..."
            value={details}
            onChange={(e) => setDetails(e.target.value)}
            className="w-full rounded-xl border border-white/10 bg-black/40 px-4 py-2.5 text-white"
          />
          <button
            type="submit"
            className="w-full cursor-pointer rounded-xl bg-rose-600 py-3 font-semibold text-white"
          >
            Enviar Denúncia
          </button>
        </form>
        {msg && <p className="mt-4 text-xs text-emerald-300">{msg}</p>}
      </div>
    </div>
  );
}

export default function ReportPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-xs text-zinc-400">Carregando...</div>}>
      <ReportFormInner />
    </Suspense>
  );
}
