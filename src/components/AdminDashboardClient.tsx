"use client";

import { useEffect, useState } from "react";
import { DollarSign, Film, ShieldAlert, UploadCloud, Users, X } from "lucide-react";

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

interface CategoryRow {
  id: string;
  slug: string;
  name: string;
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
  const [categories, setCategories] = useState<CategoryRow[]>([]);
  const [plans, setPlans] = useState<PlanRow[]>([]);
  const [reports, setReports] = useState<ReportRow[]>([]);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);

  // Bulk Category Importer state
  const [targetScope, setTargetScope] = useState<"SINGLE_CATEGORY" | "ALL_CATEGORIES">("SINGLE_CATEGORY");
  const [categoryId, setCategoryId] = useState("");
  const [mode, setMode] = useState<"BOTH" | "PORNHUB" | "XVIDEOS" | "FEED_URL" | "URL_LIST">("BOTH");
  const [customKeyword, setCustomKeyword] = useState("");
  const [feedUrl, setFeedUrl] = useState("");
  const [urlsText, setUrlsText] = useState("");
  const [producerName, setProducerName] = useState("Noirvé Cinema");
  const [rightsHolderName, setRightsHolderName] = useState("Noirvé Media Group");
  const [licenseType, setLicenseType] = useState<"OWNED" | "LICENSED" | "API_PARTNER">("API_PARTNER");
  const [licenseDocumentRef, setLicenseDocumentRef] = useState("REF-WEBMASTER-PARTNER-AGREEMENT-2026");
  const [tierStrategy, setTierStrategy] = useState<
    "AUTO_80_PAID" | "ALL_BASIC" | "ALL_PREMIUM" | "ALL_VIP" | "ALL_FREE"
  >("AUTO_80_PAID");
  const [maxItems, setMaxItems] = useState(1000);
  const [confirmed, setConfirmed] = useState(false);
  const [batchResults, setBatchResults] = useState<Array<{ category: string; importedCount: number; platform: string }> | null>(null);

  async function loadAll() {
    const [ov, pl, rp] = await Promise.all([
      fetch("/api/admin/overview").then((r) => r.json()),
      fetch("/api/admin/plans").then((r) => r.json()),
      fetch("/api/admin/reports").then((r) => r.json()),
    ]);
    if (ov.metrics) setMetrics(ov.metrics);
    if (ov.categories) {
      setCategories(ov.categories);
      if (!categoryId && ov.categories[0]) setCategoryId(ov.categories[0].id);
    }
    if (pl.plans) setPlans(pl.plans);
    if (rp.reports) setReports(rp.reports);
  }

  useEffect(() => {
    loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function submitBulkImport(e: React.FormEvent) {
    e.preventDefault();
    setImporting(true);
    setBatchResults(null);

    const isAutomated = mode === "BOTH" || mode === "PORNHUB" || mode === "XVIDEOS";
    const catsToProcess =
      targetScope === "ALL_CATEGORIES"
        ? categories
        : categories.filter((c) => c.id === categoryId);

    if (catsToProcess.length === 0) {
      setStatusMsg("Nenhuma categoria selecionada para extração.");
      setImporting(false);
      return;
    }

    let grandTotalCreated = 0;
    const summaryMap: Record<string, number> = {};

    try {
      for (let cIdx = 0; cIdx < catsToProcess.length; cIdx++) {
        const cat = catsToProcess[cIdx];
        let catTotal = 0;

        // Lotes de 25 por requisição para manter o tempo de execução abaixo de 3s
        // e nunca estourar o limite de CPU/timeout da Cloudflare Workers
        const batchSize = isAutomated ? Math.min(25, maxItems) : maxItems;
        // Margem extra de lotes para compensar vídeos duplicados já presentes no banco
        const totalBatches = isAutomated ? Math.ceil(maxItems / batchSize) + 8 : 1;
        let emptyBatchCount = 0;
        let currentPage = 1;

        for (let bIdx = 0; bIdx < totalBatches; bIdx++) {
          const remaining = maxItems - catTotal;
          if (remaining <= 0) break;

          const currentBatchMax = Math.min(batchSize, remaining);
          const pageStart = currentPage;

          setStatusMsg(
            catsToProcess.length > 1
              ? `[Categoria ${cIdx + 1}/${catsToProcess.length}: ${cat.name}] Extraindo lote ${bIdx + 1}/${totalBatches} (+${catTotal}/${maxItems} importados)...`
              : `[${cat.name}] Extraindo lote ${bIdx + 1}/${totalBatches} (+${catTotal}/${maxItems} importados)...`
          );

          // Executa com tentativas automáticas em caso de resposta transitória 503/502/504
          let res: Response | null = null;
          let retries = 2;
          let data: { error?: string; createdCount?: number } | null = null;

          while (retries >= 0) {
            try {
              res = await fetch("/api/admin/importer/bulk", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  targetScope: "SINGLE_CATEGORY",
                  categoryId: cat.id,
                  mode,
                  customKeyword: customKeyword.trim() || undefined,
                  pageStart,
                  feedUrl: mode === "FEED_URL" ? feedUrl : undefined,
                  urlsText: mode === "URL_LIST" ? urlsText : undefined,
                  producerName: producerName || "Noirvé Partner Network",
                  rightsHolderName: rightsHolderName || "Licensed Webmaster Network",
                  licenseType,
                  licenseDocumentRef: licenseDocumentRef || "REF-WEBMASTER-PARTNER-AGREEMENT-2026",
                  tierStrategy,
                  maxItems: Number(currentBatchMax),
                  confirm18PlusAndAuthorized: confirmed,
                }),
              });

              if (res.status === 503 || res.status === 502 || res.status === 504) {
                if (retries > 0) {
                  retries--;
                  setStatusMsg(`Servidor Cloudflare ocupado (HTTP ${res.status}). Aguardando 2s antes de tentar novamente...`);
                  await new Promise((r) => setTimeout(r, 2000));
                  continue;
                }
              }

              const rawText = await res.text();
              try {
                data = JSON.parse(rawText);
              } catch {
                data = null;
              }
              break;
            } catch {
              if (retries > 0) {
                retries--;
                await new Promise((r) => setTimeout(r, 2000));
                continue;
              }
              break;
            }
          }

          if (!res || !res.ok || !data) {
            // Em vez de abortar todo o processo, registra aviso e segue para o próximo lote/página
            currentPage += 2;
            emptyBatchCount++;
            if (emptyBatchCount >= 4) break;
            await new Promise((r) => setTimeout(r, 1000));
            continue;
          }

          const created = Number(data.createdCount || 0);
          catTotal += created;
          grandTotalCreated += created;

          // Avança a paginação para o próximo lote
          currentPage += isAutomated ? 2 : 1;

          if (created === 0 && isAutomated) {
            emptyBatchCount++;
            if (emptyBatchCount >= 4) {
              break;
            }
          } else {
            emptyBatchCount = 0;
          }

          // Pequeno intervalo entre lotes para estabilidade máxima
          await new Promise((r) => setTimeout(r, 400));
        }

        summaryMap[cat.name] = catTotal;
      }

      const summaryList = Object.entries(summaryMap).map(([category, importedCount]) => ({
        category,
        importedCount,
        platform: mode,
      }));

      setBatchResults(summaryList);
      setStatusMsg(
        `Sucesso: ${grandTotalCreated} vídeo(s) extraídos e publicados em ${catsToProcess.length} categoria(s)!`
      );
      setFeedUrl("");
      setUrlsText("");
      setConfirmed(false);
      loadAll();
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setStatusMsg(`Erro durante a extração: ${msg}`);
    } finally {
      setImporting(false);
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
      setStatusMsg(`Plan ${plan.name} updated.`);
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
      setStatusMsg("Report updated.");
      loadAll();
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-5">
        <div>
          <h1 className="font-serif text-3xl font-semibold text-white">
            Admin Dashboard
          </h1>
          <p className="text-xs text-zinc-400">
            Global revenue, subscribers, Bulk Category Importer, and 18+ compliance.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {(
            [
              ["overview", "Overview"],
              ["importer", "Bulk Category Importer"],
              ["plans", "Plans & Pricing"],
              ["reports", "Reports"],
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
          <StatCard icon={Users} label="Total Users" value={String(metrics.totalUsers)} />
          <StatCard
            icon={Users}
            label="Active Subscribers"
            value={String(metrics.activeSubscribers)}
          />
          <StatCard
            icon={DollarSign}
            label="MRR (Monthly Recurring)"
            value={`US$ ${(metrics.mrrCents / 100).toFixed(2)}`}
          />
          <StatCard
            icon={DollarSign}
            label="Total Revenue"
            value={`US$ ${(metrics.totalRevenueCents / 100).toFixed(2)}`}
          />
          <StatCard
            icon={Film}
            label="Published Videos"
            value={String(metrics.publishedVideos)}
          />
          <StatCard
            icon={UploadCloud}
            label="Pending Imports"
            value={String(metrics.pendingImports)}
          />
          <StatCard
            icon={ShieldAlert}
            label="Open Reports"
            value={String(metrics.openReports)}
          />
          <StatCard
            icon={X}
            label="Canceled Subscriptions"
            value={String(metrics.canceledSubscriptions)}
          />
          <StatCard
            icon={DollarSign}
            label="Pending Payments"
            value={String(metrics.pendingPayments)}
          />
          <StatCard
            icon={DollarSign}
            label="Refunds / Chargebacks"
            value={String(metrics.refundedPayments)}
          />
        </div>
      )}

      {tab === "importer" && (
        <form
          onSubmit={submitBulkImport}
          className="mx-auto max-w-3xl space-y-4 rounded-2xl border border-white/10 bg-[#111116] p-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-4">
            <div>
              <h2 className="text-lg font-semibold text-white">
                Extrator de Vídeos Pornhub & XVideos (Até 1.000 por Categoria)
              </h2>
              <p className="text-xs text-zinc-400">
                Extração automatizada de metadados, thumbnails e embeds oficiais diretamente de
                Pornhub e XVideos, com suporte a extração em lote para todas as categorias.
              </p>
            </div>
          </div>

          {/* Escopo de Destino: Uma Categoria vs Todas as Categorias */}
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-rose-400">
                Escopo de Extração
              </label>
              <select
                value={targetScope}
                onChange={(e) =>
                  setTargetScope(e.target.value as "SINGLE_CATEGORY" | "ALL_CATEGORIES")
                }
                className="w-full rounded-xl border border-rose-500/40 bg-black/40 px-3 py-2 text-xs font-semibold text-rose-200"
              >
                <option value="SINGLE_CATEGORY">Apenas a Categoria Selecionada</option>
                <option value="ALL_CATEGORIES">
                  ⚡ TODAS as Categorias do Sistema (Até 1.000 em cada!)
                </option>
              </select>
            </div>

            {targetScope === "SINGLE_CATEGORY" ? (
              <div>
                <label className="mb-1 block text-xs text-zinc-400">Categoria Alvo</label>
                <select
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-xs text-white"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.slug})
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <div>
                <label className="mb-1 block text-xs text-zinc-400">Categorias Afetadas</label>
                <div className="rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-xs text-emerald-300">
                  {categories.length} categorias cadastradas (processamento sequencial)
                </div>
              </div>
            )}
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs text-zinc-400">Fonte de Extração</label>
              <select
                value={mode}
                onChange={(e) =>
                  setMode(
                    e.target.value as "BOTH" | "PORNHUB" | "XVIDEOS" | "FEED_URL" | "URL_LIST"
                  )
                }
                className="w-full rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-xs text-white"
              >
                <option value="BOTH">Ambos: Pornhub + XVideos</option>
                <option value="PORNHUB">Pornhub (API Oficial Webmaster)</option>
                <option value="XVIDEOS">XVideos (Extrator Oficial)</option>
                <option value="FEED_URL">Feed RSS / JSON de Parceiro</option>
                <option value="URL_LIST">Lista Manual de URLs (1 por linha)</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs text-zinc-400">
                Máximo de Vídeos por Categoria
              </label>
              <input
                type="number"
                min={1}
                max={1000}
                value={maxItems}
                onChange={(e) => setMaxItems(Number(e.target.value))}
                className="w-full rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-xs font-semibold text-rose-300"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs text-zinc-400">
                Palavra-chave Customizada (Opcional)
              </label>
              <input
                type="text"
                placeholder="Ex: amateur, milf, couples..."
                value={customKeyword}
                onChange={(e) => setCustomKeyword(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-xs text-white"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs text-zinc-400">Estratégia de Acesso (Planos)</label>
              <select
                value={tierStrategy}
                onChange={(e) =>
                  setTierStrategy(
                    e.target.value as
                      | "AUTO_80_PAID"
                      | "ALL_BASIC"
                      | "ALL_PREMIUM"
                      | "ALL_VIP"
                      | "ALL_FREE"
                  )
                }
                className="w-full rounded-xl border border-rose-500/40 bg-black/40 px-3 py-2 text-xs text-rose-200"
              >
                <option value="AUTO_80_PAID">Automático (80% Pago / 20% Grátis)</option>
                <option value="ALL_BASIC">Todos em Plano BASIC ($9.90)</option>
                <option value="ALL_PREMIUM">Todos em Plano PREMIUM ($19.90)</option>
                <option value="ALL_VIP">Todos em Plano VIP ($29.90)</option>
                <option value="ALL_FREE">Todos Abertos (FREE)</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs text-zinc-400">Tipo de Licenciamento</label>
              <select
                value={licenseType}
                onChange={(e) =>
                  setLicenseType(e.target.value as "OWNED" | "LICENSED" | "API_PARTNER")
                }
                className="w-full rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-xs text-white"
              >
                <option value="API_PARTNER">API Oficial de Parceiro (Pornhub / XVideos)</option>
                <option value="LICENSED">Contrato de Licença Autorizada</option>
                <option value="OWNED">Produção Própria Autorizada</option>
              </select>
            </div>
          </div>

          {mode === "FEED_URL" && (
            <input
              type="url"
              required
              placeholder="URL do Feed RSS/XML ou JSON oficial do parceiro"
              value={feedUrl}
              onChange={(e) => setFeedUrl(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-black/40 px-3 py-2.5 text-xs text-white"
            />
          )}

          {mode === "URL_LIST" && (
            <textarea
              required
              rows={6}
              placeholder={"Cole URLs autorizadas (uma por linha, opcional | Título):\nhttps://www.xvideos.com/video.../exemplo | Cena 1\nhttps://www.pornhub.com/view_video.php?viewkey=ph123 | Cena 2"}
              value={urlsText}
              onChange={(e) => setUrlsText(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-black/40 px-3 py-2.5 text-xs text-white"
            />
          )}

          <div className="grid gap-3 sm:grid-cols-3">
            <input
              type="text"
              required
              placeholder="Produtora / Estúdio"
              value={producerName}
              onChange={(e) => setProducerName(e.target.value)}
              className="rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-xs text-white"
            />
            <input
              type="text"
              required
              placeholder="Titular dos Direitos"
              value={rightsHolderName}
              onChange={(e) => setRightsHolderName(e.target.value)}
              className="rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-xs text-white"
            />
            <input
              type="text"
              required
              placeholder="Referência Contratual / 2257"
              value={licenseDocumentRef}
              onChange={(e) => setLicenseDocumentRef(e.target.value)}
              className="rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-xs text-white"
            />
          </div>

          <label className="flex items-start gap-2 text-xs text-zinc-300">
            <input
              type="checkbox"
              checked={confirmed}
              onChange={(e) => setConfirmed(e.target.checked)}
              className="mt-0.5 accent-rose-600"
            />
            <span>
              Confirmo que todos os performers têm mais de 18 anos e que a importação cumpre os
              termos de distribuição e conformidade 18 U.S.C. § 2257.
            </span>
          </label>

          <button
            type="submit"
            disabled={importing}
            className="w-full cursor-pointer rounded-xl bg-gradient-to-r from-rose-600 via-pink-600 to-purple-700 py-3 text-xs font-semibold text-white shadow-lg transition-opacity hover:opacity-95 disabled:opacity-60"
          >
            {importing
              ? targetScope === "ALL_CATEGORIES"
                ? `Extraindo até ${maxItems} vídeos para CADA categoria...`
                : `Extraindo até ${maxItems} vídeos da categoria selecionada...`
              : targetScope === "ALL_CATEGORIES"
              ? `🚀 Extrair até ${maxItems} vídeos para TODAS as ${categories.length} Categorias`
              : `Extrair até ${maxItems} Vídeos para a Categoria Selecionada`}
          </button>

          {/* Resumo do Lote Executado */}
          {batchResults && batchResults.length > 0 && (
            <div className="mt-4 rounded-xl border border-white/10 bg-black/40 p-4">
              <h3 className="mb-2 text-xs font-semibold text-emerald-400">
                Relatório de Importação por Categoria:
              </h3>
              <div className="grid gap-2 sm:grid-cols-2">
                {batchResults.map((b, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between rounded-lg border border-white/5 bg-white/5 px-3 py-1.5 text-xs text-zinc-300"
                  >
                    <span>{b.category}</span>
                    <span className="font-semibold text-emerald-400">
                      +{b.importedCount} vídeos
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </form>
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
            <p className="text-xs text-zinc-400">No reports submitted.</p>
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
                    {r.details} (by {r.reporterEmail})
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => resolveReport(r.id, "RESOLVED_REMOVED")}
                    className="cursor-pointer rounded-lg bg-rose-600 px-3 py-1.5 font-semibold text-white"
                  >
                    Remove Video
                  </button>
                  <button
                    onClick={() => resolveReport(r.id, "DISMISSED")}
                    className="cursor-pointer rounded-lg border border-white/15 px-3 py-1.5 text-zinc-300"
                  >
                    Dismiss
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
        <label className="text-zinc-400">Monthly (USD)</label>
        <input
          type="number"
          step="0.01"
          value={monthly}
          onChange={(e) => setMonthly(e.target.value)}
          className="mt-1 w-full rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-white"
        />
      </div>
      <div>
        <label className="text-zinc-400">Annual (USD)</label>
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
        Save Prices
      </button>
    </div>
  );
}
