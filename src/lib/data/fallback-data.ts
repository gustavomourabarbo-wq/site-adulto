import categoryCountsRaw from "../../../category-counts.json";
import realFallbackCatalogRaw from "./fallback-catalog.json";

export interface FallbackCategory {
  id: string;
  name: string;
  slug: string;
  description: string;
  sortOrder: number;
  count: number;
  _count: { videos: number };
}

export interface FallbackPlan {
  id: string;
  slug: string;
  name: string;
  description: string;
  monthlyPriceCents: number;
  annualPriceCents: number;
  currency: string;
  tierLevel: number;
  trialDays: number;
  sortOrder: number;
  featuresJson: string;
  isActive: boolean;
}

export interface FallbackVideo {
  id: string;
  slug: string;
  title: string;
  description: string;
  categoryId: string;
  tagsJson: string;
  thumbnailUrl: string;
  previewUrl: string | null;
  storageProvider: string;
  externalVideoId: string;
  durationSeconds: number;
  resolution: string;
  producerName: string;
  requiredTier: string;
  isFeatured: boolean;
  isExclusive: boolean;
  status: string;
  viewsCount: number;
  publishedAt: Date;
  category: {
    id: string;
    name: string;
    slug: string;
  };
}

export const FALLBACK_CATEGORIES: FallbackCategory[] = (
  categoryCountsRaw as Array<{ id: string; name: string; slug: string; count: number }>
).map((c, idx) => ({
  id: c.id || `cat_${c.slug.replace(/[^a-z0-9]/g, "_")}`,
  name: c.name,
  slug: c.slug,
  description: `Acervo oficial de produções e vídeos da categoria ${c.name}.`,
  sortOrder: idx,
  count: c.count || 0,
  _count: { videos: c.count || 0 },
}));

export const FALLBACK_PLANS: FallbackPlan[] = [
  {
    id: "plan_basic",
    slug: "basic",
    name: "BASIC",
    description: "Acesso essencial ao catálogo selecionado em Full HD 1080p.",
    monthlyPriceCents: 1490,
    annualPriceCents: 11990,
    currency: "BRL",
    tierLevel: 1,
    trialDays: 0,
    sortOrder: 1,
    featuresJson: JSON.stringify([
      "Catálogo Basic em Full HD 1080p",
      "Streaming rápido e sem anúncios",
      "Compatível com Celular, Tablet e Computador",
      "1 tela simultânea",
    ]),
    isActive: true,
  },
  {
    id: "plan_premium",
    slug: "premium",
    name: "PREMIUM",
    description: "Experiência completa com lançamentos exclusivos e qualidade Ultra HD 4K.",
    monthlyPriceCents: 2990,
    annualPriceCents: 29090,
    currency: "BRL",
    tierLevel: 2,
    trialDays: 0,
    sortOrder: 2,
    featuresJson: JSON.stringify([
      "Todo o catálogo Basic + Lançamentos Premium",
      "Qualidade máxima Ultra HD 4K",
      "Acesso antecipado a novos vídeos diários",
      "Até 2 telas simultâneas",
    ]),
    isActive: true,
  },
  {
    id: "plan_vip",
    slug: "vip",
    name: "VIP PASS",
    description: "Acesso total irrestrito, coleções originais, 4K HDR e prioridade máxima.",
    monthlyPriceCents: 4990,
    annualPriceCents: 49090,
    currency: "BRL",
    tierLevel: 3,
    trialDays: 0,
    sortOrder: 3,
    featuresJson: JSON.stringify([
      "Acesso total irrestrito (Basic + Premium + VIP)",
      "Ultra HD 4K sem compressão de bitrate",
      "Bastidores, cenas completas e sem cortes",
      "Até 4 telas simultâneas + atendimento VIP",
    ]),
    isActive: true,
  },
];

type RawFallbackVideo = Omit<FallbackVideo, "publishedAt"> & { publishedAt: string };

export const FALLBACK_VIDEOS: FallbackVideo[] = (
  realFallbackCatalogRaw as RawFallbackVideo[]
).map((v) => ({
  ...v,
  publishedAt: new Date(v.publishedAt),
}));

/**
 * Seleciona vídeos reais do catálogo de emergência para categorias específicas
 * que não possuem itens dedicados diretos no JSON compacto.
 */
export function createCategoryDynamicVideos(cat: FallbackCategory, count = 12): FallbackVideo[] {
  if (FALLBACK_VIDEOS.length === 0) return [];
  const catWords = cat.name
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length >= 3);

  const semanticMatches = FALLBACK_VIDEOS.filter((v) => {
    const hay = `${v.title} ${v.tagsJson} ${v.category.name}`.toLowerCase();
    return catWords.some((w) => hay.includes(w));
  });

  if (semanticMatches.length >= 4) {
    return semanticMatches.slice(0, count);
  }

  // Distribui determinísticamente vídeos reais variados com base no slug da categoria
  const offset =
    cat.slug.split("").reduce((acc, ch) => acc + ch.charCodeAt(0), 0) %
    FALLBACK_VIDEOS.length;

  const picked: FallbackVideo[] = [];
  for (let i = 0; i < Math.min(count, FALLBACK_VIDEOS.length); i++) {
    const base = FALLBACK_VIDEOS[(offset + i * 7) % FALLBACK_VIDEOS.length];
    picked.push({
      ...base,
      category: {
        id: cat.id,
        name: cat.name,
        slug: cat.slug,
      },
    });
  }
  return picked;
}
