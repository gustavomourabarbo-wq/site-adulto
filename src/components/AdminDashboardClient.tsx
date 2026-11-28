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
  const [categoryId, setCategoryId] = useState("");
  const [mode, setMode] = useState<"FEED_URL" | "URL_LIST">("FEED_URL");
  const [feedUrl, setFeedUrl] = useState("");
  const [urlsText, setUrlsText] = useState("");
  const [producerName, setProducerName] = useState("");
  const [rightsHolderName, setRightsHolderName] = useState("");
  const [licenseType, setLicenseType] = useState<"OWNED" | "LICENSED" | "API_PARTNER">("LICENSED");
  const [licenseDocumentRef, setLicenseDocumentRef] = useState("");
  const [tierStrategy, setTierStrategy] = useState<
    "AUTO_80_PAID" | "ALL_BASIC" | "ALL_PREMIUM" | "ALL_VIP" | "ALL_FREE"
  >("AUTO_80_PAID");
  const [maxItems, setMaxItems] = useState(1000);
  const [confirmed, setConfirmed] = useState(false);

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
    setStatusMsg("Importing category batch...");
    try {
      const res = await fetch("/api/admin/importer/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          categoryId,
          mode,
          feedUrl: mode === "FEED_URL" ? feedUrl : undefined,
          urlsText: mode === "URL_LIST" ? urlsText : undefined,
          producerName,
          rightsHolderName,
          licenseType,
          licenseDocumentRef,
          tierStrategy,
          maxItems: Number(maxItems),
          confirm18PlusAndAuthorized: confirmed,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatusMsg(data.error || "Bulk import failed.");
        return;
      }
      setStatusMsg(`Successfully imported and published ${data.createdCount} video(s) into the selected category.`);
      setFeedUrl("");
      setUrlsText("");
      setConfirmed(false);
      loadAll();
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
          <h2 className="text-lg font-semibold text-white">
            Bulk Category Importer (Up to 1,000 Videos per Batch)
          </h2>
          <p className="text-xs text-zinc-400">
            Import an entire licensed category via official partner RSS/JSON feed URL or
            a bulk list of authorized XVideos / Pornhub URLs. HTML scraping and paywall/DRM
            bypassing are strictly disabled.
          </p>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs text-zinc-400">Target Category</label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-xs text-white"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs text-zinc-400">Access Tier Strategy</label>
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
                <option value="AUTO_80_PAID">Auto (80% Paid / 20% Free)</option>
                <option value="ALL_BASIC">All Paid — BASIC ($9.90)</option>
                <option value="ALL_PREMIUM">All Paid — PREMIUM ($19.90)</option>
                <option value="ALL_VIP">All Paid — VIP ($29.90)</option>
                <option value="ALL_FREE">All Free (FREE)</option>
              </select>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs text-zinc-400">Import Source</label>
              <select
                value={mode}
                onChange={(e) => setMode(e.target.value as "FEED_URL" | "URL_LIST")}
                className="w-full rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-xs text-white"
              >
                <option value="FEED_URL">Official Category Feed / API (RSS/JSON)</option>
                <option value="URL_LIST">Bulk URL List (1 per line)</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs text-zinc-400">Max Videos (up to 1,000)</label>
              <input
                type="number"
                min={1}
                max={1000}
                value={maxItems}
                onChange={(e) => setMaxItems(Number(e.target.value))}
                className="w-full rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-xs text-white"
              />
            </div>
          </div>

          {mode === "FEED_URL" ? (
            <input
              type="url"
              required
              placeholder="Official partner category RSS/XML or JSON feed URL"
              value={feedUrl}
              onChange={(e) => setFeedUrl(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-black/40 px-3 py-2.5 text-xs text-white"
            />
          ) : (
            <textarea
              required
              rows={6}
              placeholder={"Paste licensed URLs (one per line, optional | Title):\nhttps://www.xvideos.com/video.../example | Midnight Scene\nhttps://www.pornhub.com/view_video.php?viewkey=ph123 | Velvet Studio"}
              value={urlsText}
              onChange={(e) => setUrlsText(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-black/40 px-3 py-2.5 text-xs text-white"
            />
          )}

          <div className="grid gap-3 sm:grid-cols-3">
            <input
              type="text"
              required
              placeholder="Producer / Studio"
              value={producerName}
              onChange={(e) => setProducerName(e.target.value)}
              className="rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-xs text-white"
            />
            <input
              type="text"
              required
              placeholder="Rights Holder"
              value={rightsHolderName}
              onChange={(e) => setRightsHolderName(e.target.value)}
              className="rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-xs text-white"
            />
            <select
              value={licenseType}
              onChange={(e) =>
                setLicenseType(e.target.value as "OWNED" | "LICENSED" | "API_PARTNER")
              }
              className="rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-xs text-white"
            >
              <option value="LICENSED">Licensed Contract</option>
              <option value="API_PARTNER">Official API Partner</option>
              <option value="OWNED">Owned Production</option>
            </select>
          </div>

          <input
            type="text"
            required
            placeholder="License Agreement / 18 U.S.C. § 2257 Reference"
            value={licenseDocumentRef}
            onChange={(e) => setLicenseDocumentRef(e.target.value)}
            className="w-full rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-xs text-white"
          />

          <label className="flex items-start gap-2 text-xs text-zinc-300">
            <input
              type="checkbox"
              checked={confirmed}
              onChange={(e) => setConfirmed(e.target.checked)}
              className="mt-0.5 accent-rose-600"
            />
            <span>
              I confirm all items in this batch are owned or properly licensed and all
              performers are 18+ with verified records on file.
            </span>
          </label>

          <button
            type="submit"
            disabled={importing}
            className="w-full cursor-pointer rounded-xl bg-gradient-to-r from-rose-600 to-purple-700 py-3 text-xs font-semibold text-white disabled:opacity-60"
          >
            {importing ? "Importing Batch..." : "Import Category in Bulk"}
          </button>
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
