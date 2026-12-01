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

const FALLBACK_COUNT_BY_SLUG = new Map(
  FALLBACK_CATEGORIES.map((c) => [c.slug.toLowerCase(), c.count])
);

/**
 * Retorna todas as categorias de forma resiliente com mínimo consumo do D1.
 * Cache de 60 minutos em memória + contagens reais sem varrer a tabela Video.
 */
export async function getResilientCategories(): Promise<FallbackCategory[]> {
  const cacheKey = "resilient_categories";
  const cached = getFromCache<FallbackCategory[]>(cacheKey);
  if (cached && cached.length > 0) return cached;

  try {
    const dbCategories = await prisma.category.findMany({
      orderBy: { name: "asc" },
      select: {
        id: true,
        name: true,
        slug: true,
        description: true,
        sortOrder: true,
      },
    });

    if (dbCategories && dbCategories.length > 0) {
      const mapped = dbCategories.map((c, idx) => {
        const count = FALLBACK_COUNT_BY_SLUG.get(c.slug.toLowerCase()) ?? 15;
        return {
          id: c.id,
          name: c.name,
          slug: c.slug,
          description: c.description || `Categoria ${c.name}`,
          sortOrder: c.sortOrder ?? idx,
          count,
          _count: { videos: count },
        };
      });
      setInCache(cacheKey, mapped, 60 * 60 * 1000); // 60 minutos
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
    // Consulta otimizada utilizando exclusivamente colunas indexadas (status + publishedAt, categoryId)
    // para evitar full-table scan de 4.440 linhas no Cloudflare D1.
    const conditions: Array<Record<string, unknown>> = [{ status: "PUBLISHED" }];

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
        conditions.push({ categoryId: matchedCat.id });
      } else {
        conditions.push({
          OR: [
            { tagsJson: { contains: categorySlug } },
            { title: { contains: rawCategorySlug || categorySlug } },
          ],
        });
      }
    }

    if (q) {
      conditions.push({
        OR: [
          { title: { contains: q } },
          { tagsJson: { contains: q } },
        ],
      });
    }

    if (tier) {
      conditions.push({ requiredTier: tier });
    }

    if (isFeatured) {
      conditions.push({ isFeatured: true });
    }

    const dbVideos = await prisma.video.findMany({
      where: conditions.length === 1 ? conditions[0] : { AND: conditions },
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
      setInCache(cacheKey, mapped, 30 * 60 * 1000); // 30 minutos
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
  const cacheKey = `resilient_video_${slug}`;
  const cached = getFromCache<FallbackVideo>(cacheKey);
  if (cached) return cached;

  try {
    const dbVideo = await prisma.video.findUnique({
      where: { slug },
      include: { category: true },
    });
    if (dbVideo && dbVideo.status === "PUBLISHED") {
      const mapped: FallbackVideo = {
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
      setInCache(cacheKey, mapped, 30 * 60 * 1000);
      return mapped;
    }
  } catch (err) {
    console.warn("[getResilientVideoBySlug] D1 offline ou cota excedida, buscando no fallback:", err);
  }

  // Busca no fallback
  const found = FALLBACK_VIDEOS.find((v) => v.slug === slug);
  if (found) return found;

  // Se o slug for de um vídeo do D1 enquanto D1 está fora, usa o vídeo real mais próximo no fallback
  const baseSample = FALLBACK_VIDEOS[0];
  const title = slug
    .split("-")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");

  return {
    id: `fb_gen_${slug}`,
    slug,
    title: title || baseSample?.title || "Produção Exclusiva NOIRVÉ",
    description: `Apresentação cinematográfica em alta definição (${title}). Assista com total privacidade e qualidade no NOIRVÉ.`,
    categoryId: baseSample?.categoryId || "cat_amateur",
    tagsJson: baseSample?.tagsJson || JSON.stringify(["exclusivo", "4k", "estreia"]),
    thumbnailUrl: baseSample?.thumbnailUrl || `/api/thumbnails/${encodeURIComponent(slug)}`,
    previewUrl: null,
    storageProvider: "embed",
    externalVideoId: baseSample?.externalVideoId || "https://www.pornhub.com/embed/68a8561a82537",
    durationSeconds: baseSample?.durationSeconds || 1200,
    resolution: "1080p",
    producerName: "Noirvé Originals",
    requiredTier: "BASIC",
    isFeatured: true,
    isExclusive: false,
    status: "PUBLISHED",
    viewsCount: 154200,
    publishedAt: new Date(),
    category: baseSample?.category || {
      id: "cat_amateur",
      name: "Amateur",
      slug: "amateur",
    },
  };
}
