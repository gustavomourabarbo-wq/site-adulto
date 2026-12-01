/**
 * Verifica se uma URL de thumbnail assinada (ex: pix-cdn77 ou pix-fl)
 * já expirou ou está prestes a expirar nos próximos 5 minutos.
 */
export function isThumbnailUrlExpired(url: string): boolean {
  if (!url) return true;
  const nowSec = Math.floor(Date.now() / 1000);

  const validToMatch = /[?&]validto=(\d+)/.exec(url);
  if (validToMatch) {
    return Number(validToMatch[1]) <= nowSec + 300;
  }

  const expMatch = /[~?&]exp=(\d+)/.exec(url);
  if (expMatch) {
    return Number(expMatch[1]) <= nowSec + 300;
  }

  return false;
}

/**
 * Extrai o ID (viewkey) do vídeo a partir de uma URL embed do Pornhub.
 */
export function extractPornhubId(externalVideoId?: string | null): string | null {
  if (!externalVideoId) return null;
  const match = /pornhub\.com\/embed\/([a-zA-Z0-9]+)/i.exec(externalVideoId);
  if (match) return match[1];
  return null;
}

/**
 * Garante uma URL de thumbnail válida. Caso a URL assinada do banco esteja expirada,
 * redireciona para o endpoint `/api/thumbnails/live` que renova a assinatura em tempo real.
 */
export function resolveVideoThumbnailUrl(params: {
  thumbnailUrl: string;
  externalVideoId?: string | null;
  slug: string;
}): string {
  const { thumbnailUrl, externalVideoId, slug } = params;
  if (!thumbnailUrl || isThumbnailUrlExpired(thumbnailUrl)) {
    const phId = extractPornhubId(externalVideoId);
    if (phId) {
      return `/api/thumbnails/live?id=${encodeURIComponent(phId)}&slug=${encodeURIComponent(slug)}`;
    }
    return `/api/thumbnails/${encodeURIComponent(slug)}`;
  }
  return thumbnailUrl;
}
