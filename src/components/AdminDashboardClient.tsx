"use client";

import { useEffect, useState } from "react";
import { Check, DollarSign, Film, ShieldAlert, UploadCloud, Users, X } from "lucide-react";

interface OverviewMetrics {
  totalUsers: number;
  activeSubscribers: number;
  mrrCents: number;
  totalRevenueCents: number;
  canceledSubscriptions: number;
  pendingPayments: number;
  refundedPayments: number;
  publishedVideos: number;
  pendingImports: number;
  openReports: number;
}

interface PlanRow {
  id: string;
  slug: string;
  name: string;
  monthlyPriceCents: number;
  annualPriceCents: number;
  trialDays: number;
  isActive: boolean;
}

interface ImportJobRow {
  id: string;
  sourceType: string;
  sourceUrl: string | null;
  status: string;
  extractedTitle: string;
  producerName: string;
  licenseType: string;
  licenseDocumentRef: string;
  rightsHolderName: string;
}

interface ReportRow {
  id: string;
  reason: string;
  details: string;
  reporterEmail: string;
  status: string;
  video: { id: string; title: string; slug: string };
}

export function AdminDashboardClient() {
  const [tab, setTab] = useState<"overview" | "importer" | "plans" | "reports">("overview");
  const [metrics, setMetrics] = useState<OverviewMetrics | null>(null);
  const [plans, setPlans] = useState<PlanRow[]>([]);
  const [jobs, setJobs] = useState<ImportJobRow[]>([]);
  const [reports, setReports] = useState<ReportRow[]>([]);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  // Content Importer form
  const [impSourceType, setImpSourceType] = useState<"URL" | "UPLOAD" | "API" | "FEED">("URL");
  const [impUrl, setImpUrl] = useState("");
  const [impTitle, setImpTitle] = useState("");
  const [impDesc, setImpDesc] = useState("");
  const [impProducer, setImpProducer] = useState("");
  const [impLicenseType, setImpLicenseType] = useState<"OWNED" | "LICENSED" | "API_PARTNER">("LICENSED");
  const [impLicenseRef, setImpLicenseRef] = useState("");
  const [impRightsHolder, setImpRightsHolder] = useState("");
  const [impThumbnail, setImpThumbnail] = useState("");
  const [impEmbedUrl, setImpEmbedUrl] = useState("");
  const [impTier, setImpTier] = useState<"AUTO" | "BASIC" | "PREMIUM" | "VIP" | "FREE">("AUTO");
  const [impConfirmed, setImpConfirmed] = useState(false);

  async function loadAll() {
    const [ov, pl, im, rp] = await Promise.all([
      fetch("/api/admin/overview").then((r) => r.json()),
      fetch("/api/admin/plans").then((r) => r.json()),
      fetch("/api/admin/importer").then((r) => r.json()),
      fetch("/api/admin/reports").then((r) => r.json()),
    ]);
    if (ov.metrics) setMetrics(ov.metrics);
    if (pl.plans) setPlans(pl.plans);
    if (im.jobs) setJobs(im.jobs);
    if (rp.reports) setReports(rp.reports);
  }

  useEffect(() => {
    loadAll();
  }, []);

  async function inspectUrl() {
    if (!impUrl) return;
    setStatusMsg("Inspecionando metadados públicos autorizados...");
    const res = await fetch(`/api/admin/importer?inspectUrl=${encodeURIComponent(impUrl)}`);
    const data = await res.json();
    if (data.metadata) {
      if (data.metadata.title) setImpTitle(data.metadata.title);
      if (data.metadata.description) setImpDesc(data.metadata.description);
      if (data.metadata.thumbnail) setImpThumbnail(data.metadata.thumbnail);
      if (data.metadata.officialEmbedUrl) setImpEmbedUrl(data.metadata.officialEmbedUrl);
      if (data.metadata.platform === "xvideos") setImpProducer((p) => p || "XVideos Partner");
      if (data.metadata.platform === "pornhub") setImpProducer((p) => p || "Pornhub Partner");
      setStatusMsg(
        data.metadata.warnings?.length
          ? data.metadata.warnings.join(" ")
          : `Metadados extraídos de ${data.metadata.originDomain}${
              data.metadata.officialEmbedUrl ? " (Embed oficial detectado)" : ""
            }.`
      );
    } else {
      setStatusMsg(data.error || "Falha ao inspecionar URL.");
    }
  }

  async function submitImport(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/importer", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        sourceType: impSourceType,
        sourceUrl: impUrl || undefined,
        extractedTitle: impTitle,
        extractedDescription: impDesc,
        extractedThumbnail: impThumbnail,
        producerName: impProducer,
        licenseType: impLicenseType,
        licenseDocumentRef: impLicenseRef,
        rightsHolderName: impRightsHolder,
        confirm18PlusAndAuthorized: impConfirmed,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setStatusMsg(data.error || "Erro ao registrar importação.");
      return;
    }
    setStatusMsg("Importação enviada para revisão administrativa.");
    setImpTitle("");
    setImpUrl("");
    setImpLicenseRef("");
    setImpConfirmed(false);
    loadAll();
  }

  async function reviewImport(
    id: string,
    decision: "APPROVE" | "REJECT",
    tierOverride?: "AUTO" | "FREE" | "BASIC" | "PREMIUM" | "VIP"
  ) {
    const res = await fetch(`/api/admin/importer/${id}/review`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        decision,
        requiredTier: tierOverride || impTier,
        embedUrl: impEmbedUrl || undefined,
      }),
    });
    if (res.ok) {
      setStatusMsg(
        decision === "APPROVE"
          ? "Conteúdo aprovado e publicado no catálogo."
          : "Importação rejeitada."
      );
      loadAll();
    }
  }

  async function updatePlanPrice(plan: PlanRow, monthlyUsd: string, annualUsd: string) {
    const monthlyPriceCents = Math.round(Number(monthlyUsd) * 100);
    const annualPriceCents = Math.round(Number(annualUsd) * 100);
    const res = await fetch("/api/admin/plans", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: plan.id,
        monthlyPriceCents,
        annualPriceCents,
        trialDays: plan.trialDays,
        isActive: plan.isActive,
      }),
    });
    if (res.ok) {
      setStatusMsg(`Plano ${plan.name} atualizado.`);
      loadAll();
    }
  }

  async function resolveReport(id: string, status: "RESOLVED_REMOVED" | "DISMISSED") {
    const res = await fetch("/api/admin/reports", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    if (res.ok) {
      setStatusMsg("Denúncia atualizada.");
      loadAll();
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-5">
        <div>
          <h1 className="font-serif text-3xl font-semibold text-white">
            Painel Administrativo
          </h1>
          <p className="text-xs text-zinc-400">
            Gestão global de receita, assinantes, Content Importer e conformidade 18+.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {(
            [
              ["overview", "Visão Geral"],
              ["importer", "Content Importer"],
              ["plans", "Planos & Preços"],
              ["reports", "Denúncias"],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              onClick={() => setTab(key)}
              className={`cursor-pointer rounded-xl px-4 py-2 text-xs font-semibold transition ${
                tab === key
                  ? "bg-rose-600 text-white"
                  : "border border-white/10 bg-[#111116] text-zinc-300 hover:text-white"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {statusMsg && (
        <div className="mb-6 rounded-xl border border-purple-500/40 bg-purple-950/30 p-3 text-xs text-purple-200">
          {statusMsg}
        </div>
      )}

      {tab === "overview" && metrics && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <StatCard icon={Users} label="Usuários" value={String(metrics.totalUsers)} />
          <StatCard
            icon={Users}
            label="Assinantes Ativos"
            value={String(metrics.activeSubscribers)}
          />
          <StatCard
            icon={DollarSign}
            label="MRR (Receita Recorrente)"
            value={`US$ ${(metrics.mrrCents / 100).toFixed(2)}`}
          />
          <StatCard
            icon={DollarSign}
            label="Receita Total"
            value={`US$ ${(metrics.totalRevenueCents / 100).toFixed(2)}`}
          />
          <StatCard
            icon={Film}
            label="Vídeos Publicados"
            value={String(metrics.publishedVideos)}
          />
          <StatCard
            icon={UploadCloud}
            label="Aguardando Aprovação"
            value={String(metrics.pendingImports)}
          />
          <StatCard
            icon={ShieldAlert}
            label="Denúncias Abertas"
            value={String(metrics.openReports)}
          />
          <StatCard
            icon={X}
            label="Assinaturas Canceladas"
            value={String(metrics.canceledSubscriptions)}
          />
          <StatCard
            icon={DollarSign}
            label="Pagamentos Pendentes"
            value={String(metrics.pendingPayments)}
          />
          <StatCard
            icon={DollarSign}
            label="Reembolsos / Chargebacks"
            value={String(metrics.refundedPayments)}
          />
        </div>
      )}

      {tab === "importer" && (
        <div className="grid gap-8 lg:grid-cols-2">
          <form
            onSubmit={submitImport}
            className="space-y-4 rounded-2xl border border-white/10 bg-[#111116] p-6"
          >
            <h2 className="text-base font-semibold text-white">
              EXTRATOR &amp; CONTENT IMPORTER (XVideos / Pornhub / Upload)
            </h2>
            <p className="text-xs text-zinc-400">
              Extrai metadados públicos e URLs de embed oficial de parceiros XVideos e
              Pornhub autorizados (sem contornar DRM/paywalls) e aplica distribuição de
              planos (padrão: maioria pago).
            </p>

            <div className="flex flex-wrap items-center gap-2 text-[11px]">
              <span className="text-zinc-400">Nível ao aprovar:</span>
              <select
                value={impTier}
                onChange={(e) =>
                  setImpTier(
                    e.target.value as "AUTO" | "BASIC" | "PREMIUM" | "VIP" | "FREE"
                  )
                }
                className="rounded-lg border border-rose-500/40 bg-black/50 px-2.5 py-1 text-rose-200"
              >
                <option value="AUTO">Automático (80% Pago / 20% Grátis)</option>
                <option value="BASIC">Pago — BASIC (US$ 9,90)</option>
                <option value="PREMIUM">Pago — PREMIUM (US$ 19,90)</option>
                <option value="VIP">Pago — VIP (US$ 29,90)</option>
                <option value="FREE">Grátis (FREE)</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <select
                value={impSourceType}
                onChange={(e) =>
                  setImpSourceType(e.target.value as "URL" | "UPLOAD" | "API" | "FEED")
                }
                className="rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-xs text-white"
              >
                <option value="URL">Importação por URL</option>
                <option value="UPLOAD">Upload Manual</option>
                <option value="API">API Oficial de Fornecedor</option>
                <option value="FEED">Feed Autorizado</option>
              </select>

              <select
                value={impLicenseType}
                onChange={(e) =>
                  setImpLicenseType(
                    e.target.value as "OWNED" | "LICENSED" | "API_PARTNER"
                  )
                }
                className="rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-xs text-white"
              >
                <option value="OWNED">Produção Própria</option>
                <option value="LICENSED">Licenciado (Contrato)</option>
                <option value="API_PARTNER">Parceiro API Oficial</option>
              </select>
            </div>

            <div className="flex gap-2">
              <input
                type="url"
                placeholder="URL autorizada (opcional para upload)"
                value={impUrl}
                onChange={(e) => setImpUrl(e.target.value)}
                className="flex-1 rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-xs text-white"
              />
              <button
                type="button"
                onClick={inspectUrl}
                className="cursor-pointer rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs text-zinc-200"
              >
                Extrair Metadados
              </button>
            </div>

            <input
              type="text"
              required
              placeholder="Título do vídeo"
              value={impTitle}
              onChange={(e) => setImpTitle(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-xs text-white"
            />
            <textarea
              placeholder="Descrição"
              value={impDesc}
              onChange={(e) => setImpDesc(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-xs text-white"
              rows={2}
            />
            <div className="grid grid-cols-2 gap-3">
              <input
                type="text"
                required
                placeholder="Produtor / Estúdio"
                value={impProducer}
                onChange={(e) => setImpProducer(e.target.value)}
                className="rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-xs text-white"
              />
              <input
                type="text"
                required
                placeholder="Titular dos Direitos"
                value={impRightsHolder}
                onChange={(e) => setImpRightsHolder(e.target.value)}
                className="rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-xs text-white"
              />
            </div>
            <input
              type="text"
              required
              placeholder="Referência do Contrato / Registro 2257"
              value={impLicenseRef}
              onChange={(e) => setImpLicenseRef(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-xs text-white"
            />

            <label className="flex items-start gap-2 text-xs text-zinc-300">
              <input
                type="checkbox"
                checked={impConfirmed}
                onChange={(e) => setImpConfirmed(e.target.checked)}
                className="mt-0.5 accent-rose-600"
              />
              <span>
                Confirmo que o conteúdo é próprio ou licenciado e que todos os
                participantes são maiores de 18 anos com documentação arquivada.
              </span>
            </label>

            <button
              type="submit"
              className="w-full cursor-pointer rounded-xl bg-rose-600 py-2.5 text-xs font-semibold text-white"
            >
              Enviar para Fila de Revisão
            </button>
          </form>

          <div className="space-y-3 rounded-2xl border border-white/10 bg-[#111116] p-6">
            <h2 className="text-base font-semibold text-white">
              Fila de Aprovação ({jobs.length})
            </h2>
            {jobs.map((job) => (
              <div
                key={job.id}
                className="rounded-xl border border-white/10 bg-black/40 p-4 text-xs"
              >
                <div className="flex items-center justify-between">
                  <strong className="text-white">{job.extractedTitle}</strong>
                  <span className="rounded bg-white/10 px-2 py-0.5 text-[10px]">
                    {job.status}
                  </span>
                </div>
                <p className="mt-1 text-zinc-400">
                  {job.producerName} • {job.licenseType} ({job.licenseDocumentRef})
                </p>
                {job.status === "PENDING_REVIEW" && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button
                      onClick={() => reviewImport(job.id, "APPROVE", "AUTO")}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-[11px] font-semibold text-white"
                    >
                      <Check className="h-3.5 w-3.5" /> Aprovar ({impTier})
                    </button>
                    <button
                      onClick={() => reviewImport(job.id, "APPROVE", "PREMIUM")}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-rose-600 px-3 py-1.5 text-[11px] font-semibold text-white"
                    >
                      Publicar Pago (PREMIUM)
                    </button>
                    <button
                      onClick={() => reviewImport(job.id, "APPROVE", "FREE")}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-emerald-500/40 px-3 py-1.5 text-[11px] text-emerald-300"
                    >
                      Publicar Grátis
                    </button>
                    <button
                      onClick={() => reviewImport(job.id, "REJECT")}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-rose-500/40 px-3 py-1.5 text-[11px] text-rose-300"
                    >
                      <X className="h-3.5 w-3.5" /> Rejeitar
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "plans" && (
        <div className="grid gap-4 md:grid-cols-3">
          {plans.map((p) => (
            <PlanEditorCard key={p.id} plan={p} onSave={updatePlanPrice} />
          ))}
        </div>
      )}

      {tab === "reports" && (
        <div className="space-y-3">
          {reports.length === 0 ? (
            <p className="text-xs text-zinc-400">Nenhuma denúncia registrada.</p>
          ) : (
            reports.map((r) => (
              <div
                key={r.id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-white/10 bg-[#111116] p-4 text-xs"
              >
                <div>
                  <strong className="text-white">
                    {r.video.title} — {r.reason}
                  </strong>
                  <p className="mt-1 text-zinc-400">
                    {r.details} (por {r.reporterEmail})
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => resolveReport(r.id, "RESOLVED_REMOVED")}
                    className="cursor-pointer rounded-lg bg-rose-600 px-3 py-1.5 font-semibold text-white"
                  >
                    Remover Vídeo
                  </button>
                  <button
                    onClick={() => resolveReport(r.id, "DISMISSED")}
                    className="cursor-pointer rounded-lg border border-white/15 px-3 py-1.5 text-zinc-300"
                  >
                    Arquivar
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}

function StatCard({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-2xl border border-white/10 bg-[#111116] p-5">
      <div className="flex items-center justify-between text-zinc-400">
        <span className="text-[11px] font-medium">{label}</span>
        <Icon className="h-4 w-4 text-rose-500" />
      </div>
      <div className="mt-2 text-2xl font-bold text-white">{value}</div>
    </div>
  );
}

function PlanEditorCard({
  plan,
  onSave,
}: {
  plan: PlanRow;
  onSave: (p: PlanRow, monthly: string, annual: string) => Promise<void>;
}) {
  const [monthly, setMonthly] = useState((plan.monthlyPriceCents / 100).toFixed(2));
  const [annual, setAnnual] = useState((plan.annualPriceCents / 100).toFixed(2));

  return (
    <div className="space-y-3 rounded-2xl border border-white/10 bg-[#111116] p-5 text-xs">
      <h3 className="text-sm font-bold text-white">{plan.name}</h3>
      <div>
        <label className="text-zinc-400">Mensal (USD)</label>
        <input
          type="number"
          step="0.01"
          value={monthly}
          onChange={(e) => setMonthly(e.target.value)}
          className="mt-1 w-full rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-white"
        />
      </div>
      <div>
        <label className="text-zinc-400">Anual (USD)</label>
        <input
          type="number"
          step="0.01"
          value={annual}
          onChange={(e) => setAnnual(e.target.value)}
          className="mt-1 w-full rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-white"
        />
      </div>
      <button
        onClick={() => onSave(plan, monthly, annual)}
        className="w-full cursor-pointer rounded-xl bg-rose-600 py-2 font-semibold text-white"
      >
        Salvar Preços
      </button>
    </div>
  );
}
