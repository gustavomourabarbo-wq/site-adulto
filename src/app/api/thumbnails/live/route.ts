import { NextRequest, NextResponse } from "next/server";
import { isThumbnailUrlExpired } from "@/lib/thumbnails";

interface CachedThumb {
  url: string;
  expiresAt: number;
}

const thumbCache = new Map<string, CachedThumb>();
const CACHE_TTL_MS = 6 * 60 * 60 * 1000; // 6 horas

const BROWSER_UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36";

async function fetchFreshPornhubThumb(videoId: string): Promise<string | null> {
  // 1. Tenta Webmasters API oficial do Pornhub (rápida e leve)
  try {
    const res = await fetch(
      `https://www.pornhub.com/webmasters/video_by_id?id=${encodeURIComponent(videoId)}`,
      {
        headers: {
          "User-Agent": BROWSER_UA,
          Accept: "application/json",
        },
        signal: AbortSignal.timeout(5000),
      }
    );

    if (res.ok) {
      const data = (await res.json()) as {
        video?: {
          default_thumb?: string;
          thumb?: string;
          thumbs?: Array<{ src?: string }>;
        };
      };
      const candidate =
        data?.video?.default_thumb ||
        data?.video?.thumb ||
        data?.video?.thumbs?.[0]?.src;
      if (candidate && candidate.startsWith("http") && !isThumbnailUrlExpired(candidate)) {
        return candidate.replace(/\\\//g, "/");
      }
    }
  } catch {
    // Tenta fallback via embed HTML
  }

  // 2. Fallback via página de embed oficial
  try {
    const embedRes = await fetch(
      `https://www.pornhub.com/embed/${encodeURIComponent(videoId)}`,
      {
        headers: {
          "User-Agent": BROWSER_UA,
          Accept: "text/html",
        },
        signal: AbortSignal.timeout(5000),
      }
    );
    if (embedRes.ok) {
      const html = await embedRes.text();
      const imageUrlMatch = /"image_url"\s*:\s*"([^"]+)"/.exec(html);
      const ogImageMatch =
        /<meta\s+property=["']og:image["']\s+content=["']([^"']+)["']/i.exec(html);
      const rawUrl = imageUrlMatch?.[1] || ogImageMatch?.[1];
      if (rawUrl) {
        const cleanUrl = rawUrl.replace(/\\\//g, "/");
        if (cleanUrl.startsWith("http") && !isThumbnailUrlExpired(cleanUrl)) {
          return cleanUrl;
        }
      }
    }
  } catch {
    // Sem thumbnail externa disponível
  }

  return null;
}

async function fetchImageResponse(imageUrl: string): Promise<Response | null> {
  try {
    const imgRes = await fetch(imageUrl, {
      headers: {
        "User-Agent": BROWSER_UA,
        Referer: "https://www.pornhub.com/",
        Accept: "image/avif,image/webp,image/apng,image/*,*/*;q=0.8",
      },
      signal: AbortSignal.timeout(6000),
    });

    const ct = imgRes.headers.get("content-type") || "";
    if (imgRes.ok && ct.startsWith("image/")) {
      return imgRes;
    }
  } catch {
    // Falha na busca da imagem
  }
  return null;
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id")?.trim() || "";
  const slug = searchParams.get("slug")?.trim() || "noirve-video";

  if (id) {
    let targetUrl: string | null = null;
    const cached = thumbCache.get(id);
    if (cached && Date.now() < cached.expiresAt && !isThumbnailUrlExpired(cached.url)) {
      targetUrl = cached.url;
    }

    if (!targetUrl) {
      targetUrl = await fetchFreshPornhubThumb(id);
      if (targetUrl) {
        thumbCache.set(id, {
          url: targetUrl,
          expiresAt: Date.now() + CACHE_TTL_MS,
        });
      }
    }

    if (targetUrl) {
      let imgRes = await fetchImageResponse(targetUrl);

      // Se a URL em cache tiver falhado (ex: token invalidado), renova uma vez
      if (!imgRes) {
        thumbCache.delete(id);
        const refreshedUrl = await fetchFreshPornhubThumb(id);
        if (refreshedUrl) {
          thumbCache.set(id, {
            url: refreshedUrl,
            expiresAt: Date.now() + CACHE_TTL_MS,
          });
          imgRes = await fetchImageResponse(refreshedUrl);
        }
      }

      if (imgRes) {
        const buffer = await imgRes.arrayBuffer();
        const contentType = imgRes.headers.get("content-type") || "image/jpeg";
        return new NextResponse(buffer, {
          status: 200,
          headers: {
            "Content-Type": contentType,
            "Cache-Control": "public, max-age=21600, s-maxage=21600",
          },
        });
      }
    }
  }

  // Fallback garantido para SVG estilizado da plataforma (nunca retorna imagem quebrada)
  const fallbackTarget = new URL(`/api/thumbnails/${encodeURIComponent(slug)}`, req.url);
  return NextResponse.redirect(fallbackTarget, {
    status: 302,
    headers: {
      "Cache-Control": "public, max-age=300",
    },
  });
}
