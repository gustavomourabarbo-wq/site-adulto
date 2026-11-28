import { z } from "zod";

export const ImportSubmissionSchema = z.object({
  sourceType: z.enum(["URL", "UPLOAD", "API", "FEED"]),
  sourceUrl: z.string().url().optional().or(z.literal("")),
  extractedTitle: z.string().min(3).max(160),
  extractedDescription: z.string().max(2000).default(""),
  extractedThumbnail: z.string().max(500).default(""),
  extractedDurationSec: z.number().int().min(1).max(36000).default(600),
  extractedResolution: z.enum(["720p", "1080p", "4K"]).default("1080p"),
  producerName: z.string().min(2).max(120),
  licenseType: z.enum(["OWNED", "LICENSED", "API_PARTNER"]),
  licenseDocumentRef: z.string().min(4).max(300),
  rightsHolderName: z.string().min(2).max(120),
  confirm18PlusAndAuthorized: z.literal(true, {
    errorMap: () => ({
      message: "Confirmação obrigatória de maioridade (18+) e autorização de licenciamento.",
    }),
  }),
});

export type ImportSubmissionInput = z.infer<typeof ImportSubmissionSchema>;

export interface ExtractedUrlMetadata {
  title: string;
  description: string;
  thumbnail: string;
  originDomain: string;
  platform: "xvideos" | "pornhub" | "other";
  officialEmbedUrl: string;
  suggestedTier: "FREE" | "BASIC" | "PREMIUM" | "VIP";
  warnings: string[];
}

export interface ExtractedVideoItem {
  title: string;
  description: string;
  thumbnailUrl: string;
  embedUrl: string;
  durationSeconds: number;
  originPlatform: "pornhub" | "xvideos";
  externalId: string;
  tags: string[];
}

const RESTRICTED_BYPASS_PATTERNS = [
  /login/i,
  /signin/i,
  /auth/i,
  /paywall/i,
  /drm/i,
  /token=/i,
  /cookie/i,
];

/**
 * Converte string ou número de duração em segundos.
 * Suporta formatos: "12:34", "1:05:20", "15 min", "45 sec" ou número inteiro.
 */
export function parseDurationToSeconds(duration: string | number | undefined | null): number {
  if (typeof duration === "number") return Math.max(1, Math.round(duration));
  if (!duration) return 600;

  const raw = String(duration).trim();
  const parts = raw.split(":").map(Number);
  if (parts.length === 2 && !isNaN(parts[0]) && !isNaN(parts[1])) {
    return Math.max(1, parts[0] * 60 + parts[1]);
  }
  if (parts.length === 3 && !isNaN(parts[0]) && !isNaN(parts[1]) && !isNaN(parts[2])) {
    return Math.max(1, parts[0] * 3600 + parts[1] * 60 + parts[2]);
  }

  const minMatch = /(\d+)\s*min/i.exec(raw);
  if (minMatch) return Math.max(1, parseInt(minMatch[1], 10) * 60);

  const secMatch = /(\d+)\s*sec/i.exec(raw);
  if (secMatch) return Math.max(1, parseInt(secMatch[1], 10));

  const parsedInt = parseInt(raw, 10);
  return isNaN(parsedInt) || parsedInt <= 0 ? 600 : parsedInt;
}

/**
 * Remove menções a logotipos, nomes de terceiros e marcas d'água de títulos.
 */
export function cleanVideoTitle(rawTitle: string): string {
  return rawTitle
    .replace(/pornhub(?:\.com)?/gi, "Noirvé")
    .replace(/xvideos(?:\.com)?/gi, "Noirvé")
    .replace(/x-videos/gi, "Noirvé")
    .replace(/\s{2,}/g, " ")
    .trim();
}

/**
 * Mapeamento de termos otimizados para busca de categorias no Pornhub e XVideos.
 */
export function getCategorySearchKeywords(slug: string, name: string): string {
  const s = slug.toLowerCase();
  const mappings: Record<string, string> = {
    originals: "hd exclusive",
    cinematic: "erotic romance",
    "after-hours": "party night",
    couples: "couples romantic",
    "solo-art": "solo glamour",
    backstage: "behind the scenes",
    amador: "amateur",
    amateur: "amateur",
    casais: "couples",
    novinhas: "18 19 college",
    loiras: "blonde",
    morenas: "brunette",
    ruivas: "redhead",
    latinas: "latina",
    milf: "milf",
    pov: "pov",
    anal: "anal",
    massagem: "massage",
    fantasia: "cosplay fantasy",
    "asian-woman": "asian",
    "black-woman": "black ebony",
    "bi-sexual": "bisexual",
    "cam-porn": "webcam",
    "fucked-up-family": "step fantasy",
    "solo-and-masturbation": "solo masturbation",
  };

  if (mappings[s]) return mappings[s];
  return (
    name
      .toLowerCase()
      .replace(/[^a-z0-9 ]+/g, " ")
      .trim() ||
    s
      .replace(/-[0-9]+$/, "")
      .replace(/-/g, " ")
      .trim()
  );
}

/**
 * Sugere o tier do vídeo mantendo a maioria (80%) em planos pagos (BASIC/PREMIUM/VIP)
 * e 20% como grátis (FREE) para atrair visitantes.
 */
export function suggestMajorityPaidTier(seedIndex?: number): "FREE" | "BASIC" | "PREMIUM" | "VIP" {
  const bucket = typeof seedIndex === "number" ? seedIndex % 10 : Math.floor(Math.random() * 10);
  if (bucket < 2) return "FREE"; // 20% grátis
  if (bucket < 5) return "BASIC"; // 30% Basic
  if (bucket < 8) return "PREMIUM"; // 30% Premium
  return "VIP"; // 20% VIP
}

export function detectPlatformAndEmbed(parsed: URL): {
  platform: "xvideos" | "pornhub" | "other";
  officialEmbedUrl: string;
} {
  const host = parsed.hostname.toLowerCase();

  if (host.includes("xvideos.com")) {
    const match = /\/video\.?([a-z0-9]+)/i.exec(parsed.pathname);
    const id = match?.[1] || "";
    return {
      platform: "xvideos",
      officialEmbedUrl: id ? `https://www.xvideos.com/embedframe/${id}` : "",
    };
  }

  if (host.includes("pornhub.com")) {
    const viewkey = parsed.searchParams.get("viewkey") || "";
    return {
      platform: "pornhub",
      officialEmbedUrl: viewkey ? `https://www.pornhub.com/embed/${viewkey}` : "",
    };
  }

  return { platform: "other", officialEmbedUrl: "" };
}

interface PornhubApiResponse {
  videos?: Array<{
    video_id?: string;
    title?: string;
    duration?: string | number;
    default_thumb?: string;
    thumb?: string;
    views?: string | number;
    tags?: Array<string | { tag_name?: string }>;
    [key: string]: unknown;
  }>;
}

/**
 * Extrator oficial da API de Webmaster do Pornhub.
 * Pagina de 1 a N até atingir maxItems (até 1.000 vídeos).
 */
export async function extractPornhubCategory(
  searchTerm: string,
  maxItems = 1000,
  pageStart = 1,
  onProgress?: (currentCount: number) => void
): Promise<ExtractedVideoItem[]> {
  const items: ExtractedVideoItem[] = [];
  const seenIds = new Set<string>();
  const limit = Math.min(Math.max(1, maxItems), 1000);

  let page = Math.max(1, pageStart);
  const maxPages = page + Math.ceil(limit / 20) + 12; // margem para duplicatas e paginação profunda
  const term = searchTerm.trim() || "amateur";
  let emptyPagesCount = 0;

  while (items.length < limit && page <= maxPages) {
    try {
      // Tenta primeiro como category=, se falhar ou vazio tenta como search=
      let apiUrl = `https://www.pornhub.com/webmasters/search?category=${encodeURIComponent(term)}&page=${page}`;
      let res = await fetch(apiUrl, {
        headers: {
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
          Accept: "application/json",
        },
        signal: AbortSignal.timeout(5000),
      }).catch(() => null);

      let json: PornhubApiResponse | null = null;
      if (res && res.ok) {
        try {
          json = (await res.json()) as PornhubApiResponse;
        } catch {
          json = null;
        }
      }

      if (!json || !Array.isArray(json.videos) || json.videos.length === 0) {
        // Fallback para parâmetro search=
        apiUrl = `https://www.pornhub.com/webmasters/search?search=${encodeURIComponent(term)}&page=${page}`;
        res = await fetch(apiUrl, {
          headers: {
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
            Accept: "application/json",
          },
          signal: AbortSignal.timeout(5000),
        }).catch(() => null);
        if (res && res.ok) {
          try {
            json = (await res.json()) as PornhubApiResponse;
          } catch {
            json = null;
          }
        }
      }

      const list = json?.videos ?? [];
      if (list.length === 0) {
        break; // sem mais vídeos disponíveis nessa categoria
      }

      let addedThisPage = 0;
      for (const v of list) {
        if (items.length >= limit) break;

        const videoId = String(v.video_id || "");
        if (!videoId || seenIds.has(videoId)) continue;
        seenIds.add(videoId);

        const title = cleanVideoTitle(String(v.title || "Cinema Video").trim());
        const durationSeconds = parseDurationToSeconds(v.duration as string | number);
        const defaultThumb = String(v.default_thumb || v.thumb || "");
        const thumb = defaultThumb.replace(/\\\//g, "/");
        const embedUrl = `https://www.pornhub.com/embed/${videoId}`;

        const tags: string[] = [];
        if (Array.isArray(v.tags)) {
          for (const t of v.tags) {
            let str = typeof t === "string" ? t : typeof t === "object" && t !== null && "tag_name" in t ? String((t as { tag_name: string }).tag_name) : "";
            str = str.toLowerCase();
            if (str && !str.includes("pornhub") && !str.includes("xvideos")) {
              tags.push(str);
            }
          }
        }

        items.push({
          title: title.slice(0, 160),
          description: `Produção cinematográfica exclusiva em alta definição (${title}). Duração: ${Math.round(durationSeconds / 60)} min.`,
          thumbnailUrl: thumb || "/api/thumbnails/velvet-midnight",
          embedUrl,
          durationSeconds,
          originPlatform: "pornhub",
          externalId: videoId,
          tags: tags.slice(0, 10),
        });

        addedThisPage++;
      }

      if (onProgress) onProgress(items.length);

      if (addedThisPage === 0) {
        emptyPagesCount++;
        if (emptyPagesCount >= 3) break;
      } else {
        emptyPagesCount = 0;
      }

      page++;
      // Pequeno intervalo respeitoso entre requisições
      await new Promise((r) => setTimeout(r, 80));
    } catch {
      break;
    }
  }

  return items;
}

/**
 * Extrator com paginação de categorias do XVideos.
 * Percorre até atingir maxItems (até 1.000 vídeos).
 */
export async function extractXvideosCategory(
  searchTerm: string,
  maxItems = 1000,
  pageStart = 1,
  onProgress?: (currentCount: number) => void
): Promise<ExtractedVideoItem[]> {
  const items: ExtractedVideoItem[] = [];
  const seenIds = new Set<string>();
  const limit = Math.min(Math.max(1, maxItems), 1000);

  let page = Math.max(1, pageStart);
  const maxPages = page + Math.ceil(limit / 20) + 12;
  const term = searchTerm.trim() || "amateur";
  let emptyPagesCount = 0;

  while (items.length < limit && page <= maxPages) {
    try {
      const url = `https://www.xvideos.com/?k=${encodeURIComponent(term)}&p=${page}`;
      const res = await fetch(url, {
        headers: {
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
          Accept: "text/html,application/xhtml+xml",
        },
        signal: AbortSignal.timeout(5000),
      }).catch(() => null);

      if (!res || !res.ok) break;

      const html = await res.text();
      const thumbBlocks = html.split('<div id="video_');
      if (thumbBlocks.length <= 1) break;

      let addedThisPage = 0;
      for (let i = 1; i < thumbBlocks.length; i++) {
        if (items.length >= limit) break;
        const block = thumbBlocks[i];

        const idMatch = /^([0-9a-zA-Z]+)/.exec(block);
        const id = idMatch ? idMatch[1] : "";
        if (!id || seenIds.has(id)) continue;
        seenIds.add(id);

        const titleMatch = /title="([^"]+)"/.exec(block);
        const title = titleMatch ? cleanVideoTitle(titleMatch[1].trim()) : "";
        if (!title) continue;

        const imgMatch = /(?:data-src|src)="([^"]+\.(?:jpg|jpeg|png|webp)[^"]*)"/.exec(block);
        const thumbnail = imgMatch ? imgMatch[1].replace(/\\\//g, "/") : "";

        const durMatch = /class="duration">([^<]+)<\/span>/.exec(block);
        const durationStr = durMatch ? durMatch[1].trim() : "";
        const durationSeconds = parseDurationToSeconds(durationStr);

        const embedUrl = `https://www.xvideos.com/embedframe/${id}`;

        items.push({
          title: title.slice(0, 160),
          description: `Produção cinematográfica exclusiva (${title}). Duração: ${Math.round(durationSeconds / 60)} min.`,
          thumbnailUrl: thumbnail || "/api/thumbnails/velvet-midnight",
          embedUrl,
          durationSeconds,
          originPlatform: "xvideos",
          externalId: id,
          tags: [term].filter((t) => !t.includes("xvideos") && !t.includes("pornhub")),
        });

        addedThisPage++;
      }

      if (onProgress) onProgress(items.length);

      if (addedThisPage === 0) {
        emptyPagesCount++;
        if (emptyPagesCount >= 3) break;
      } else {
        emptyPagesCount = 0;
      }

      page++;
      await new Promise((r) => setTimeout(r, 80));
    } catch {
      break;
    }
  }

  return items;
}

/**
 * Extrai vídeos combinados (Pornhub, XVideos ou Ambos) até maxItems (até 1.000).
 */
export async function extractCombinedCategoryVideos(
  searchTerm: string,
  maxItems = 1000,
  source: "PORNHUB" | "XVIDEOS" | "BOTH" = "BOTH",
  pageStart = 1,
  onProgress?: (count: number) => void
): Promise<ExtractedVideoItem[]> {
  const target = Math.min(Math.max(1, maxItems), 1000);

  if (source === "PORNHUB") {
    return extractPornhubCategory(searchTerm, target, pageStart, onProgress);
  }

  if (source === "XVIDEOS") {
    return extractXvideosCategory(searchTerm, target, pageStart, onProgress);
  }

  // BOTH: metade de cada
  const half = Math.ceil(target / 2);
  const [phItems, xvItems] = await Promise.all([
    extractPornhubCategory(searchTerm, half, pageStart, onProgress),
    extractXvideosCategory(searchTerm, half, pageStart, onProgress),
  ]);

  const combined = [...phItems, ...xvItems];

  // Se uma das fontes retornou menos, tenta completar com a outra se necessário
  if (combined.length < target) {
    const missing = target - combined.length;
    if (phItems.length >= half && xvItems.length < half) {
      const extraPh = await extractPornhubCategory(searchTerm, half + missing, pageStart + 3, onProgress);
      for (const item of extraPh) {
        if (!combined.some((c) => c.embedUrl === item.embedUrl) && combined.length < target) {
          combined.push(item);
        }
      }
    } else if (xvItems.length >= half && phItems.length < half) {
      const extraXv = await extractXvideosCategory(searchTerm, half + missing, pageStart + 3, onProgress);
      for (const item of extraXv) {
        if (!combined.some((c) => c.embedUrl === item.embedUrl) && combined.length < target) {
          combined.push(item);
        }
      }
    }
  }

  return combined.slice(0, target);
}

/**
 * Extrai metadados públicos (OpenGraph / embed oficial) de URLs autorizadas (incluindo
 * parceiros XVideos e Pornhub) sem contornar paywalls, DRM, autenticação ou anti-bot.
 */
export async function inspectAuthorizedSourceUrl(rawUrl: string): Promise<ExtractedUrlMetadata> {
  const parsed = new URL(rawUrl);
  if (!["http:", "https:"].includes(parsed.protocol)) {
    throw new Error("Apenas URLs HTTP/HTTPS são permitidas.");
  }

  const host = parsed.hostname.toLowerCase();
  if (
    host === "localhost" ||
    host === "127.0.0.1" ||
    host.startsWith("10.") ||
    host.startsWith("192.168.") ||
    host.endsWith(".local")
  ) {
    throw new Error("Host interno não permitido para importação.");
  }

  const { platform, officialEmbedUrl } = detectPlatformAndEmbed(parsed);
  const suggestedTier = suggestMajorityPaidTier();
  const warnings: string[] = [];

  if (RESTRICTED_BYPASS_PATTERNS.some((rx) => rx.test(rawUrl))) {
    warnings.push(
      "A URL contém parâmetros que sugerem área autenticada ou protegida. Utilize API oficial do fornecedor ou upload manual autorizado."
    );
  }

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 6000);
    const res = await fetch(rawUrl, {
      method: "GET",
      signal: controller.signal,
      headers: {
        "User-Agent": "NoirveAuthorizedImporter/1.0 (+https://noirve.example.com/compliance)",
      },
      redirect: "manual",
    });
    clearTimeout(timeout);

    if (res.status === 401 || res.status === 403 || res.status === 429) {
      return {
        title: "",
        description: "",
        thumbnail: "",
        originDomain: host,
        platform,
        officialEmbedUrl,
        suggestedTier,
        warnings: [
          `A origem (${host}) retornou HTTP ${res.status} (acesso restrito/anti-bot). Não contornamos bloqueios: use o embed oficial (${officialEmbedUrl || "se disponível"}) com autorização do titular ou faça upload manual.`,
        ],
      };
    }

    if (!res.ok) {
      return {
        title: "",
        description: "",
        thumbnail: "",
        originDomain: host,
        platform,
        officialEmbedUrl,
        suggestedTier,
        warnings: [`A origem retornou HTTP ${res.status}. Preencha os metadados manualmente.`],
      };
    }

    const contentType = res.headers.get("content-type") || "";
    if (!contentType.includes("text/html") && !contentType.includes("application/json")) {
      return {
        title: parsed.pathname.split("/").pop() || "Mídia Importada",
        description: "",
        thumbnail: "",
        originDomain: host,
        platform,
        officialEmbedUrl,
        suggestedTier,
        warnings,
      };
    }

    const text = (await res.text()).slice(0, 140_000);
    if (contentType.includes("application/json")) {
      const json = JSON.parse(text) as Record<string, unknown>;
      return {
        title: String(json.title || json.name || ""),
        description: String(json.description || ""),
        thumbnail: String(json.thumbnail || json.thumbnailUrl || ""),
        originDomain: host,
        platform,
        officialEmbedUrl,
        suggestedTier,
        warnings,
      };
    }

    const extractMeta = (prop: string) => {
      const rx = new RegExp(
        `<meta[^>]+(?:property|name)=["']${prop}["'][^>]+content=["']([^"']+)["']`,
        "i"
      );
      return rx.exec(text)?.[1] || "";
    };

    const titleTag = /<title[^>]*>([^<]+)<\/title>/i.exec(text)?.[1]?.trim() || "";

    return {
      title: extractMeta("og:title") || titleTag,
      description: extractMeta("og:description") || extractMeta("description"),
      thumbnail: extractMeta("og:image"),
      originDomain: host,
      platform,
      officialEmbedUrl,
      suggestedTier,
      warnings,
    };
  } catch {
    return {
      title: "",
      description: "",
      thumbnail: "",
      originDomain: host,
      platform,
      officialEmbedUrl,
      suggestedTier,
      warnings: [
        "Não foi possível consultar a URL remotamente. Preencha os metadados manualmente ou use upload autorizado.",
      ],
    };
  }
}
