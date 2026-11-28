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

function detectPlatformAndEmbed(parsed: URL): {
  platform: "xvideos" | "pornhub" | "other";
  officialEmbedUrl: string;
} {
  const host = parsed.hostname.toLowerCase();

  if (host.includes("xvideos.com")) {
    // Ex: https://www.xvideos.com/video.abc123/titulo ou /video12345/titulo
    const match = /\/video\.?([a-z0-9]+)/i.exec(parsed.pathname);
    const id = match?.[1] || "";
    return {
      platform: "xvideos",
      officialEmbedUrl: id ? `https://www.xvideos.com/embedframe/${id}` : "",
    };
  }

  if (host.includes("pornhub.com")) {
    // Ex: https://www.pornhub.com/view_video.php?viewkey=ph123456
    const viewkey = parsed.searchParams.get("viewkey") || "";
    return {
      platform: "pornhub",
      officialEmbedUrl: viewkey ? `https://www.pornhub.com/embed/${viewkey}` : "",
    };
  }

  return { platform: "other", officialEmbedUrl: "" };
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
