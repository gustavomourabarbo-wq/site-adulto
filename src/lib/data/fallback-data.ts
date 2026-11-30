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

const SAMPLE_TIERS = ["FREE", "BASIC", "PREMIUM", "VIP"];

const CURATED_SEED_VIDEOS = [
  {
    title: "Amador Intenso: Casal na Suíte Master",
    catSlug: "amateur",
    catName: "Amateur",
    tags: ["amateur", "amador", "casal", "hotel", "full hd"],
    thumb: "https://images.unsplash.com/photo-1518199266791-5375a83190b7?w=800&auto=format&fit=crop&q=80",
    embed: "https://www.xvideos.com/embedframe/74201991",
    duration: 1420,
    resolution: "1080p",
    producer: "Noirvé Originals",
    tier: "FREE",
    views: 342910,
  },
  {
    title: "Morena Brasileira Apaixonada e Selvagem",
    catSlug: "brunette",
    catName: "Brunette",
    tags: ["morena", "morenas", "latina", "brasileira", "intenso"],
    thumb: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=800&auto=format&fit=crop&q=80",
    embed: "https://www.xvideos.com/embedframe/73911202",
    duration: 1850,
    resolution: "4K",
    producer: "Rio Private Studio",
    tier: "BASIC",
    views: 521400,
  },
  {
    title: "Loira Escultural em Sessão VIP na Cobertura",
    catSlug: "blonde",
    catName: "Blonde",
    tags: ["loira", "loiras", "cobertura", "lingerie", "4k"],
    thumb: "https://images.unsplash.com/photo-1517841905240-472988babdf9?w=800&auto=format&fit=crop&q=80",
    embed: "https://www.xvideos.com/embedframe/74188219",
    duration: 2100,
    resolution: "4K",
    producer: "Noirvé Elite",
    tier: "PREMIUM",
    views: 890120,
  },
  {
    title: "Massagem Tântrica com Final Inesquecível",
    catSlug: "massage",
    catName: "Massage",
    tags: ["massagem", "massage", "relax", "oleo", "intenso"],
    thumb: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=800&auto=format&fit=crop&q=80",
    embed: "https://www.xvideos.com/embedframe/73891004",
    duration: 1680,
    resolution: "1080p",
    producer: "Spa Sensations",
    tier: "BASIC",
    views: 643200,
  },
  {
    title: "Novinha Universitária Primeiro Encontro",
    catSlug: "teen",
    catName: "Teen",
    tags: ["novinhas", "teen", "amador", "estudante", "pov"],
    thumb: "https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=800&auto=format&fit=crop&q=80",
    embed: "https://www.xvideos.com/embedframe/74012984",
    duration: 1340,
    resolution: "1080p",
    producer: "Campus Diaries",
    tier: "VIP",
    views: 994200,
  },
  {
    title: "Big Tits Sensational: Close Intimista",
    catSlug: "big-tits",
    catName: "Big Tits",
    tags: ["big-tits", "peitudas", "natural", "lingerie", "4k"],
    thumb: "https://images.unsplash.com/photo-1529626455594-4ff0802cfb7e?w=800&auto=format&fit=crop&q=80",
    embed: "https://www.xvideos.com/embedframe/73771923",
    duration: 1560,
    resolution: "4K",
    producer: "Noirvé Glamour",
    tier: "PREMIUM",
    views: 782000,
  },
  {
    title: "POV Realista: Ela Te Seduz Sem Pressa",
    catSlug: "pov",
    catName: "POV",
    tags: ["pov", "ponto de vista", "imersivo", "seducao"],
    thumb: "https://images.unsplash.com/photo-1508214751196-bcfd4ca60f91?w=800&auto=format&fit=crop&q=80",
    embed: "https://www.xvideos.com/embedframe/73650211",
    duration: 1980,
    resolution: "4K",
    producer: "POV Passion",
    tier: "FREE",
    views: 450100,
  },
  {
    title: "Coroa Sedutora e Experiente na Mansão",
    catSlug: "milf",
    catName: "MILF",
    tags: ["milf", "coroa", "coroas", "elegante", "mansao"],
    thumb: "https://images.unsplash.com/photo-1502685104226-ee32379fefbe?w=800&auto=format&fit=crop&q=80",
    embed: "https://www.xvideos.com/embedframe/74310928",
    duration: 2240,
    resolution: "1080p",
    producer: "Mature Elegance",
    tier: "PREMIUM",
    views: 612800,
  },
  {
    title: "Hardcore Cinema: Paixão e Intensidade Sem Cortes",
    catSlug: "hardcore",
    catName: "Hardcore",
    tags: ["hardcore", "intenso", "sem cortes", "exclusivo"],
    thumb: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=800&auto=format&fit=crop&q=80",
    embed: "https://www.xvideos.com/embedframe/74099821",
    duration: 2780,
    resolution: "4K",
    producer: "Noirvé Originals",
    tier: "VIP",
    views: 1240000,
  },
  {
    title: "Gozada Profunda e Prazer Extremo",
    catSlug: "cumshot",
    catName: "Cumshot",
    tags: ["cumshot", "gozada", "creampie", "climax"],
    thumb: "https://images.unsplash.com/photo-1488426862026-3ee34a7d66df?w=800&auto=format&fit=crop&q=80",
    embed: "https://www.xvideos.com/embedframe/73981023",
    duration: 1190,
    resolution: "1080p",
    producer: "Extreme Desire",
    tier: "BASIC",
    views: 489000,
  },
  {
    title: "Boquete Perfeito com Olhar Marcante",
    catSlug: "blowjob",
    catName: "Blowjob",
    tags: ["blowjob", "boquete", "oral", "olhar"],
    thumb: "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=800&auto=format&fit=crop&q=80",
    embed: "https://www.xvideos.com/embedframe/73872019",
    duration: 1380,
    resolution: "1080p",
    producer: "Sensual Climax",
    tier: "FREE",
    views: 710400,
  },
  {
    title: "Trio Especial: Duas Belas e Uma Noite Épica",
    catSlug: "threesome",
    catName: "Threesome",
    tags: ["threesome", "menage", "trio", "fantasia", "hotel"],
    thumb: "https://images.unsplash.com/photo-1521737604893-d14cc237f11d?w=800&auto=format&fit=crop&q=80",
    embed: "https://www.xvideos.com/embedframe/74291884",
    duration: 3100,
    resolution: "4K",
    producer: "Noirvé Elite",
    tier: "VIP",
    views: 1530000,
  },
];

export const FALLBACK_VIDEOS: FallbackVideo[] = CURATED_SEED_VIDEOS.map((item, idx) => {
  const slug = item.title
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

  const matchedCat = FALLBACK_CATEGORIES.find((c) => c.slug === item.catSlug) || {
    id: `cat_${item.catSlug}`,
    name: item.catName,
    slug: item.catSlug,
  };

  return {
    id: `fb_vid_${idx + 1}`,
    slug,
    title: item.title,
    description: `Produção cinematográfica exclusiva em alta definição (${item.title}). Assista com a máxima qualidade e privacidade no NOIRVÉ.`,
    categoryId: matchedCat.id,
    tagsJson: JSON.stringify(item.tags),
    thumbnailUrl: item.thumb,
    previewUrl: null,
    storageProvider: "embed",
    externalVideoId: item.embed,
    durationSeconds: item.duration,
    resolution: item.resolution,
    producerName: item.producer,
    requiredTier: item.tier || SAMPLE_TIERS[idx % SAMPLE_TIERS.length],
    isFeatured: idx < 6,
    isExclusive: idx % 3 === 0,
    status: "PUBLISHED",
    viewsCount: item.views,
    publishedAt: new Date(Date.now() - (idx + 1) * 3600_000 * 12),
    category: {
      id: matchedCat.id,
      name: matchedCat.name,
      slug: matchedCat.slug,
    },
  };
});
