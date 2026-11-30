import categoryCountsRaw from "../../../category-counts.json";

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
    monthlyPriceCents: 2990,
    annualPriceCents: 29090,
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
    monthlyPriceCents: 4990,
    annualPriceCents: 49090,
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
    monthlyPriceCents: 8990,
    annualPriceCents: 89090,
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

const CURATED_THUMBNAILS = [
  "https://images.unsplash.com/photo-1518199266791-5375a83190b7?w=800&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=800&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1517841905240-472988babdf9?w=800&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=800&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=800&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1529626455594-4ff0802cfb7e?w=800&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1508214751196-bcfd4ca60f91?w=800&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1502685104226-ee32379fefbe?w=800&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=800&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1488426862026-3ee34a7d66df?w=800&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=800&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1521737604893-d14cc237f11d?w=800&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1531746020798-e6953c6e8e04?w=800&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1516585427167-9f4af9627e6c?w=800&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1548142813-c348350df52b?w=800&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1524502397800-2eeaad7c3fe5?w=800&auto=format&fit=crop&q=80",
];

const WORKING_EMBEDS = [
  "https://www.xvideos.com/embedframe/74201991",
  "https://www.xvideos.com/embedframe/73911202",
  "https://www.xvideos.com/embedframe/74188219",
  "https://www.xvideos.com/embedframe/73891004",
  "https://www.xvideos.com/embedframe/74012984",
  "https://www.xvideos.com/embedframe/73771923",
  "https://www.xvideos.com/embedframe/73650211",
  "https://www.xvideos.com/embedframe/74310928",
  "https://www.xvideos.com/embedframe/74099821",
  "https://www.xvideos.com/embedframe/73981023",
  "https://www.xvideos.com/embedframe/73872019",
  "https://www.xvideos.com/embedframe/74291884",
];

const TIERS = ["FREE", "BASIC", "PREMIUM", "VIP"];

function buildFallbackCatalog(): FallbackVideo[] {
  const result: FallbackVideo[] = [];
  let counter = 1;

  // Monta vídeos dedicados para as primeiras 60 categorias principais
  const topList = FALLBACK_CATEGORIES.slice(0, 60);

  for (const cat of topList) {
    const titles = [
      `${cat.name}: Produção Especial em 4K`,
      `${cat.name}: Encontro Apaixonado Sem Cortes`,
      `${cat.name}: Sessão VIP Exclusiva`,
    ];

    titles.forEach((title, idx) => {
      const vidId = counter++;
      const thumb = CURATED_THUMBNAILS[vidId % CURATED_THUMBNAILS.length];
      const embed = WORKING_EMBEDS[vidId % WORKING_EMBEDS.length];
      const tier = TIERS[vidId % TIERS.length];
      const slug = `${cat.slug}-${idx === 0 ? "producao-4k" : idx === 1 ? "encontro-sem-cortes" : "sessao-vip"}-${vidId}`;

      result.push({
        id: `fb_vid_${vidId}`,
        slug,
        title,
        description: `Produção cinematográfica exclusiva (${title}). Assista com máxima qualidade Full HD/4K e privacidade total no NOIRVÉ.`,
        categoryId: cat.id,
        tagsJson: JSON.stringify([cat.slug, cat.name.toLowerCase(), "4k", "exclusivo"]),
        thumbnailUrl: thumb,
        previewUrl: null,
        storageProvider: "embed",
        externalVideoId: embed,
        durationSeconds: 1100 + (vidId * 47) % 2200,
        resolution: vidId % 2 === 0 ? "4K" : "1080p",
        producerName: "NOIRVÉ Studios",
        requiredTier: tier,
        isFeatured: vidId <= 16,
        isExclusive: vidId % 3 === 0,
        status: "PUBLISHED",
        viewsCount: 180000 + (vidId * 23456) % 920000,
        publishedAt: new Date(Date.now() - vidId * 3600_000 * 2),
        category: {
          id: cat.id,
          name: cat.name,
          slug: cat.slug,
        },
      });
    });
  }

  return result;
}

export const FALLBACK_VIDEOS: FallbackVideo[] = buildFallbackCatalog();

export function createCategoryDynamicVideos(cat: FallbackCategory, count = 12): FallbackVideo[] {
  const videos: FallbackVideo[] = [];
  const actionPrefixes = [
    "Sessão Completa em Alta Definição",
    "Ato Intenso e Sem Cortes",
    "Encontro Exclusivo na Suíte VIP",
    "Produção Especial em 4K HDR",
    "Close Intimista e Paixão",
    "Experiência Sensorial Máxima",
    "Clube Privado — Estreia Oficial",
    "Destaque do Mês em Ultra HD",
    "Cena Selecionada para Assinantes",
    "Diretório Original — Versão Estendida",
    "Gravação Exclusiva em Cobertura",
    "Performance Arrebatadora 4K",
  ];

  for (let i = 0; i < count; i++) {
    const seed = Math.abs((cat.slug.charCodeAt(i % cat.slug.length) * 17 + i * 31) % 1000);
    const thumb = CURATED_THUMBNAILS[(seed + i) % CURATED_THUMBNAILS.length];
    const embed = WORKING_EMBEDS[(seed + i) % WORKING_EMBEDS.length];
    const tier = TIERS[(seed + i) % TIERS.length];
    const prefix = actionPrefixes[i % actionPrefixes.length];
    const title = `${cat.name} — ${prefix}`;
    const slug = `${cat.slug}-${prefix.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${i + 1}`;

    videos.push({
      id: `fb_dyn_${cat.slug}_${i + 1}`,
      slug,
      title,
      description: `${cat.name}: ${prefix}. Conteúdo adulto verificado com reprodução fluida e sem travas no NOIRVÉ.`,
      categoryId: cat.id,
      tagsJson: JSON.stringify([cat.slug, cat.name.toLowerCase(), "4k", "estreia"]),
      thumbnailUrl: thumb,
      previewUrl: null,
      storageProvider: "embed",
      externalVideoId: embed,
      durationSeconds: 980 + (seed * 13) % 2400,
      resolution: i % 2 === 0 ? "4K" : "1080p",
      producerName: "NOIRVÉ Elite",
      requiredTier: tier,
      isFeatured: i < 3,
      isExclusive: i % 2 === 0,
      status: "PUBLISHED",
      viewsCount: 210000 + (seed * 4321) % 870000,
      publishedAt: new Date(Date.now() - (i + 1) * 3600_000 * 8),
      category: {
        id: cat.id,
        name: cat.name,
        slug: cat.slug,
      },
    });
  }

  return videos;
}
