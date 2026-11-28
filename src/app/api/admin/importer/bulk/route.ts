import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/admin-guard";
import { suggestMajorityPaidTier } from "@/lib/importer/content-importer";
import { recordAuditLog } from "@/lib/security/audit";

const BulkImportSchema = z.object({
  categoryId: z.string().min(1),
  mode: z.enum(["FEED_URL", "URL_LIST"]),
  feedUrl: z.string().url().optional().or(z.literal("")),
  urlsText: z.string().optional(),
  producerName: z.string().min(2).max(120),
  rightsHolderName: z.string().min(2).max(120),
  licenseType: z.enum(["OWNED", "LICENSED", "API_PARTNER"]).default("LICENSED"),
  licenseDocumentRef: z.string().min(4).max(300),
  tierStrategy: z.enum(["AUTO_80_PAID", "ALL_BASIC", "ALL_PREMIUM", "ALL_VIP", "ALL_FREE"]).default("AUTO_80_PAID"),
  maxItems: z.number().int().min(1).max(1000).default(200),
  confirm18PlusAndAuthorized: z.literal(true),
});

interface ParsedBulkItem {
  title: string;
  description: string;
  thumbnailUrl: string;
  embedUrl: string;
  durationSeconds: number;
}

function toOfficialEmbed(rawUrl: string): string {
  try {
    const u = new URL(rawUrl.trim());
    if (u.hostname.includes("xvideos.com")) {
      const m = /\/video\.?([a-z0-9]+)/i.exec(u.pathname);
      if (m?.[1]) return `https://www.xvideos.com/embedframe/${m[1]}`;
    }
    if (u.hostname.includes("pornhub.com")) {
      const vk = u.searchParams.get("viewkey");
      if (vk) return `https://www.pornhub.com/embed/${vk}`;
    }
  } catch {
    // ignore invalid URL
  }
  return "";
}

function parseRssOrJsonFeed(raw: string, contentType: string, maxItems: number): ParsedBulkItem[] {
  const items: ParsedBulkItem[] = [];

  if (contentType.includes("json") || raw.trim().startsWith("{") || raw.trim().startsWith("[")) {
    const parsed = JSON.parse(raw);
    const list = Array.isArray(parsed)
      ? parsed
      : Array.isArray(parsed.videos)
      ? parsed.videos
      : Array.isArray(parsed.items)
      ? parsed.items
      : [];

    for (const entry of list.slice(0, maxItems)) {
      const url = String(entry.url || entry.link || entry.embedUrl || "");
      const embedUrl = String(entry.embedUrl || toOfficialEmbed(url));
      if (!embedUrl && !url) continue;
      items.push({
        title: String(entry.title || "Vídeo Licenciado").slice(0, 150),
        description: String(entry.description || "").slice(0, 1000),
        thumbnailUrl: String(entry.thumbnail || entry.thumbnailUrl || "/api/thumbnails/velvet-midnight"),
        embedUrl: embedUrl || url,
        durationSeconds: Number(entry.durationSeconds || entry.duration || 600),
      });
    }
    return items;
  }

  // XML / RSS feed oficial de parceiro
  const itemMatches = raw.matchAll(/<item>([\s\S]*?)<\/item>/gi);
  for (const m of itemMatches) {
    if (items.length >= maxItems) break;
    const block = m[1];
    const getTag = (tag: string) => {
      const rx = new RegExp(`<${tag}[^>]*>(?:<!\\[CDATA\\[)?([\\s\\S]*?)(?:\\]\\]>)?<\\/${tag}>`, "i");
      return rx.exec(block)?.[1]?.trim() || "";
    };
    const link = getTag("link");
    const embedUrl = toOfficialEmbed(link) || link;
    const title = getTag("title");
    if (!title || !embedUrl) continue;
    const thumbMatch = /url=["']([^"']+\.(?:jpg|jpeg|png|webp)[^"']*)["']/i.exec(block);
    items.push({
      title: title.slice(0, 150),
      description: getTag("description").slice(0, 1000),
      thumbnailUrl: thumbMatch?.[1] || "/api/thumbnails/velvet-midnight",
      embedUrl,
      durationSeconds: 720,
    });
  }

  return items;
}

export async function POST(req: NextRequest) {
  const { user, error } = await requireAdmin();
  if (error) return error;

  const body = await req.json().catch(() => ({}));
  const parsed = BulkImportSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Dados inválidos para importação em massa." },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const category = await prisma.category.findUnique({ where: { id: data.categoryId } });
  if (!category) {
    return NextResponse.json({ error: "Categoria não encontrada." }, { status: 404 });
  }

  let items: ParsedBulkItem[] = [];

  if (data.mode === "FEED_URL") {
    if (!data.feedUrl) {
      return NextResponse.json({ error: "Informe a URL do Feed/API oficial." }, { status: 400 });
    }
    const u = new URL(data.feedUrl);
    const host = u.hostname.toLowerCase();
    if (host === "localhost" || host === "127.0.0.1" || host.startsWith("10.") || host.startsWith("192.168.")) {
      return NextResponse.json({ error: "Host interno não permitido." }, { status: 400 });
    }

    const res = await fetch(data.feedUrl, {
      headers: { "User-Agent": "NoirvePartnerFeedImporter/1.0" },
    }).catch(() => null);

    if (!res || !res.ok) {
      return NextResponse.json(
        {
          error:
            "Não foi possível ler o Feed/API. Não fazemos scraping de páginas HTML protegidas; utilize um endpoint RSS/XML ou JSON oficial do parceiro ou cole a lista de URLs licenciadas.",
        },
        { status: 400 }
      );
    }

    const ct = res.headers.get("content-type") || "";
    const text = await res.text();
    if (ct.includes("text/html") && !text.trim().startsWith("<rss") && !text.trim().startsWith("<?xml")) {
      return NextResponse.json(
        {
          error:
            "A URL informada retornou HTML comum, não um Feed RSS/XML ou JSON oficial. Para evitar scraping não autorizado, use um Feed oficial de parceiro ou cole a lista de URLs licenciadas.",
        },
        { status: 400 }
      );
    }

    items = parseRssOrJsonFeed(text, ct, data.maxItems);
  } else {
    const lines = (data.urlsText || "")
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean)
      .slice(0, data.maxItems);

    items = lines.map((line, idx) => {
      const [urlPart, customTitle] = line.split("|").map((s) => s.trim());
      const embedUrl = toOfficialEmbed(urlPart) || urlPart;
      return {
        title: customTitle || `${category.name} — Título #${idx + 1}`,
        description: `Conteúdo licenciado importado em lote para a categoria ${category.name}.`,
        thumbnailUrl: "/api/thumbnails/velvet-midnight",
        embedUrl,
        durationSeconds: 720,
      };
    });
  }

  if (items.length === 0) {
    return NextResponse.json({ error: "Nenhum item válido encontrado para importar." }, { status: 400 });
  }

  // Insere em lotes seguros para D1/SQLite
  let createdCount = 0;
  const now = new Date();
  const baseTs = Date.now().toString(36);

  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    const requiredTier =
      data.tierStrategy === "AUTO_80_PAID"
        ? suggestMajorityPaidTier(i)
        : data.tierStrategy === "ALL_BASIC"
        ? "BASIC"
        : data.tierStrategy === "ALL_PREMIUM"
        ? "PREMIUM"
        : data.tierStrategy === "ALL_VIP"
        ? "VIP"
        : "FREE";

    const slugBase = item.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "")
      .slice(0, 48);

    await prisma.video.create({
      data: {
        slug: `${slugBase || "video"}-${baseTs}-${i}`,
        title: item.title,
        description: item.description,
        categoryId: category.id,
        tagsJson: JSON.stringify([category.slug, data.licenseType.toLowerCase()]),
        thumbnailUrl: item.thumbnailUrl,
        storageProvider: item.embedUrl.startsWith("http") ? "embed" : "local",
        externalVideoId: item.embedUrl,
        durationSeconds: item.durationSeconds,
        resolution: "1080p",
        producerName: data.producerName,
        requiredTier,
        isFeatured: i < 4,
        isExclusive: requiredTier === "PREMIUM" || requiredTier === "VIP",
        status: "PUBLISHED",
        publishedAt: now,
      },
    });
    createdCount += 1;
  }

  await recordAuditLog({
    actorUserId: user!.id,
    action: "BULK_CATEGORY_IMPORT",
    targetType: "Category",
    targetId: category.id,
    details: {
      createdCount,
      mode: data.mode,
      tierStrategy: data.tierStrategy,
      licenseDocumentRef: data.licenseDocumentRef,
    },
  });

  return NextResponse.json({ ok: true, createdCount });
}
