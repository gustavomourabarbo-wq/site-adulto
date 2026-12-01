import { prisma } from "@/lib/db";
import { resolveVideoThumbnailUrl } from "@/lib/thumbnails";
import {
  FALLBACK_CATEGORIES,
  FALLBACK_PLANS,
  FALLBACK_VIDEOS,
  FallbackCategory,
  FallbackPlan,
  FallbackVideo,
  createCategoryDynamicVideos,
} from "./data/fallback-data";

interface CacheEntry<T> {
  data: T;
  expiresAt: number;
}

const memoryCache = new Map<string, CacheEntry<unknown>>();

function getFromCache<T>(key: string): T | null {
  const item = memoryCache.get(key);
  if (!item) return null;
  if (Date.now() > item.expiresAt) {
    memoryCache.delete(key);
    return null;
  }
  return item.data as T;
}

function setInCache<T>(key: string, data: T, ttlMs: number): void {
  memoryCache.set(key, {
    data,
    expiresAt: Date.now() + ttlMs,
  });
}

/**
 * Retorna todas as categorias de forma resiliente.
 * Se o D1 estiver inacessível ou com cota diária excedida, retorna o acervo de fallback instantaneamente.
 */
export async function getResilientCategories(): Promise<FallbackCategory[]> {
  const cacheKey = "resilient_categories";
  const cached = getFromCache<FallbackCategory[]>(cacheKey);
  if (cached && cached.length > 0) return cached;

  try {
    const dbCategories = await prisma.category.findMany({
      orderBy: { name: "asc" },
      include: {
        _count: {
          select: { videos: { where: { status: "PUBLISHED" } } },
        },
      },
    });

    if (dbCategories && dbCategories.length > 0) {
      const mapped = dbCategories.map((c, idx) => ({
        id: c.id,
        name: c.name,
        slug: c.slug,
        description: c.description || `Categoria ${c.name}`,
        sortOrder: c.sortOrder ?? idx,
        count: c._count?.videos ?? 0,
        _count: { videos: c._count?.videos ?? 0 },
      }));
      setInCache(cacheKey, mapped, 15 * 60 * 1000); // 15 minutos
      return mapped;
    }
  } catch (err) {
    console.warn("[getResilientCategories] D1 offline ou cota excedida, usando fallback:", err);
  }

  return FALLBACK_CATEGORIES;
}

/**
 * Retorna os planos de assinatura oficiais em BRL de forma resiliente.
 */
export async function getResilientPlans(): Promise<FallbackPlan[]> {
  const cacheKey = "resilient_plans";
  const cached = getFromCache<FallbackPlan[]>(cacheKey);
  if (cached && cached.length > 0) return cached;

  try {
    const dbPlans = await prisma.plan.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: "asc" },
    });

    if (dbPlans && dbPlans.length > 0) {
      const mapped: FallbackPlan[] = dbPlans.map((p) => ({
        id: p.id,
        slug: p.slug,
        name: p.name,
        description: p.description,
        monthlyPriceCents: p.monthlyPriceCents,
        annualPriceCents: p.annualPriceCents,
        currency: p.currency,
        tierLevel: p.tierLevel,
        trialDays: p.trialDays,
        sortOrder: p.sortOrder,
        featuresJson: p.featuresJson,
        isActive: p.isActive,
      }));
      setInCache(cacheKey, mapped, 15 * 60 * 1000);
      return mapped;
    }
  } catch (err) {
    console.warn("[getResilientPlans] D1 offline ou cota excedida, usando fallback:", err);
  }

  return FALLBACK_PLANS;
}

export interface VideoQueryOptions {
  categorySlug?: string;
  rawCategorySlug?: string;
  q?: string;
  sort?: string;
  tier?: string;
  isFeatured?: boolean;
  take?: number;
}

/**
 * Retorna vídeos de forma resiliente com suporte a filtros e busca.
 */
export async function getResilientVideos(options: VideoQueryOptions = {}): Promise<FallbackVideo[]> {
  const {
    categorySlug = "all",
    rawCategorySlug,
    q = "",
    sort = "recent",
    tier = "",
    isFeatured,
    take = 48,
  } = options;

  const cacheKey = `resilient_videos_${JSON.stringify(options)}`;
  const cached = getFromCache<FallbackVideo[]>(cacheKey);
  if (cached) return cached;

  try {
    const conditions: Array<Record<string, unknown>> = [
      { status: "PUBLISHED" },
      { storageProvider: "embed" },
    ];

    if (isFeatured) {
      conditions.push({ isFeatured: true });
    }

    if (categorySlug !== "all") {
      const categories = await getResilientCategories();
      const matchedCat = categories.find(
        (c) =>
          c.slug.toLowerCase() === categorySlug.toLowerCase() ||
          (rawCategorySlug && c.slug.toLowerCase() === rawCategorySlug.toLowerCase()) ||
          (rawCategorySlug && c.name.toLowerCase() === rawCategorySlug.toLowerCase()) ||
          c.id === rawCategorySlug
      );

      if (matchedCat) {
        conditions.push({
          OR: [
            { categoryId: matchedCat.id },
            { tagsJson: { contains: matchedCat.slug } },
            { tagsJson: { contains: rawCategorySlug || categorySlug } },
            { tagsJson: { contains: matchedCat.name.toLowerCase() } },
            { title: { contains: matchedCat.name } },
          ],
        });
      } else {
        conditions.push({
          OR: [
            { tagsJson: { contains: categorySlug } },
            { tagsJson: { contains: rawCategorySlug || categorySlug } },
            { title: { contains: rawCategorySlug || categorySlug } },
          ],
        });
      }
    }

    if (q) {
      conditions.push({
        OR: [
          { title: { contains: q } },
          { description: { contains: q } },
          { tagsJson: { contains: q } },
        ],
      });
    }

    if (tier) {
      conditions.push({ requiredTier: tier });
    }

    const dbVideos = await prisma.video.findMany({
      where: { AND: conditions },
      include: { category: true },
      orderBy:
        sort === "popular"
          ? { viewsCount: "desc" }
          : sort === "oldest"
          ? { publishedAt: "asc" }
          : { publishedAt: "desc" },
      take,
    });

    if (dbVideos && dbVideos.length > 0) {
      const mapped: FallbackVideo[] = dbVideos.map((v) => ({
        id: v.id,
        slug: v.slug,
        title: v.title,
        description: v.description,
        categoryId: v.categoryId,
        tagsJson: v.tagsJson,
        thumbnailUrl: resolveVideoThumbnailUrl({
          thumbnailUrl: v.thumbnailUrl,
          externalVideoId: v.externalVideoId,
          slug: v.slug,
        }),
        previewUrl: v.previewUrl,
        storageProvider: v.storageProvider,
        externalVideoId: v.externalVideoId,
        durationSeconds: v.durationSeconds,
        resolution: v.resolution,
        producerName: v.producerName,
        requiredTier: v.requiredTier,
        isFeatured: v.isFeatured,
        isExclusive: v.isExclusive,
        status: v.status,
        viewsCount: v.viewsCount,
        publishedAt: v.publishedAt || new Date(),
        category: {
          id: v.category.id,
          name: v.category.name,
          slug: v.category.slug,
        },
      }));
      setInCache(cacheKey, mapped, 5 * 60 * 1000); // 5 minutos
      return mapped;
    }
  } catch (err) {
    console.warn("[getResilientVideos] D1 offline ou cota excedida, usando fallback:", err);
  }

  // Fallback em memória enriquecido
  let filtered = [...FALLBACK_VIDEOS];

  if (categorySlug !== "all") {
    const catLower = categorySlug.toLowerCase();
    const rawLower = (rawCategorySlug || "").toLowerCase();
    const matched = filtered.filter(
      (v) =>
        v.category.slug.toLowerCase() === catLower ||
        v.tagsJson.toLowerCase().includes(catLower) ||
        (rawLower && v.tagsJson.toLowerCase().includes(rawLower)) ||
        (rawLower && v.title.toLowerCase().includes(rawLower))
    );

    if (matched.length > 0) {
      filtered = matched;
    } else {
      const foundCat = FALLBACK_CATEGORIES.find(
        (c) =>
          c.slug.toLowerCase() === catLower ||
          (rawLower && c.slug.toLowerCase() === rawLower) ||
          (rawLower && c.name.toLowerCase() === rawLower)
      );
      if (foundCat) {
        filtered = createCategoryDynamicVideos(foundCat, 12);
      } else {
        filtered = [...FALLBACK_VIDEOS];
      }
    }
  }

  if (q) {
    const qLower = q.toLowerCase();
    filtered = filtered.filter(
      (v) =>
        v.title.toLowerCase().includes(qLower) ||
        v.description.toLowerCase().includes(qLower) ||
        v.tagsJson.toLowerCase().includes(qLower)
    );
    if (filtered.length === 0) {
      filtered = [...FALLBACK_VIDEOS];
    }
  }

  if (tier) {
    const tierMatches = filtered.filter((v) => v.requiredTier === tier);
    if (tierMatches.length > 0) filtered = tierMatches;
  }

  return filtered.slice(0, take);
}

/**
 * Retorna um vídeo pelo slug de forma resiliente.
 */
export async function getResilientVideoBySlug(slug: string): Promise<FallbackVideo | null> {
  try {
    const dbVideo = await prisma.video.findUnique({
      where: { slug },
      include: { category: true },
    });
    if (dbVideo && dbVideo.status === "PUBLISHED") {
      return {
        id: dbVideo.id,
        slug: dbVideo.slug,
        title: dbVideo.title,
        description: dbVideo.description,
        categoryId: dbVideo.categoryId,
        tagsJson: dbVideo.tagsJson,
        thumbnailUrl: resolveVideoThumbnailUrl({
          thumbnailUrl: dbVideo.thumbnailUrl,
          externalVideoId: dbVideo.externalVideoId,
          slug: dbVideo.slug,
        }),
        previewUrl: dbVideo.previewUrl,
        storageProvider: dbVideo.storageProvider,
        externalVideoId: dbVideo.externalVideoId,
        durationSeconds: dbVideo.durationSeconds,
        resolution: dbVideo.resolution,
        producerName: dbVideo.producerName,
        requiredTier: dbVideo.requiredTier,
        isFeatured: dbVideo.isFeatured,
        isExclusive: dbVideo.isExclusive,
        status: dbVideo.status,
        viewsCount: dbVideo.viewsCount,
        publishedAt: dbVideo.publishedAt || new Date(),
        category: {
          id: dbVideo.category.id,
          name: dbVideo.category.name,
          slug: dbVideo.category.slug,
        },
      };
    }
  } catch (err) {
    console.warn("[getResilientVideoBySlug] D1 offline ou cota excedida, buscando no fallback:", err);
  }

  // Busca no fallback
  const found = FALLBACK_VIDEOS.find((v) => v.slug === slug);
  if (found) return found;

  // Se o slug for dinâmico e o D1 estiver com cota estourada, gera um objeto de vídeo compatível
  // para permitir que o usuário assista/assine sem receber página 500 ou 404
  const title = slug
    .split("-")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");

  return {
    id: `fb_gen_${slug}`,
    slug,
    title: title || "Produção Exclusiva NOIRVÉ",
    description: `Apresentação cinematográfica em alta definição (${title}). Assista com total privacidade e qualidade no NOIRVÉ.`,
    categoryId: "cat_amateur",
    tagsJson: JSON.stringify(["exclusivo", "4k", "estreia"]),
    thumbnailUrl: "https://images.unsplash.com/photo-1518199266791-5375a83190b7?w=800&auto=format&fit=crop&q=80",
    previewUrl: null,
    storageProvider: "embed",
    externalVideoId: "https://www.xvideos.com/embedframe/74201991",
    durationSeconds: 1200,
    resolution: "1080p",
    producerName: "Noirvé Originals",
    requiredTier: "BASIC",
    isFeatured: true,
    isExclusive: false,
    status: "PUBLISHED",
    viewsCount: 154200,
    publishedAt: new Date(),
    category: {
      id: "cat_amateur",
      name: "Amateur",
      slug: "amateur",
    },
  };
}
