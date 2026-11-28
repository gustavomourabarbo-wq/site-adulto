import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/admin-guard";
import {
  extractCombinedCategoryVideos,
  getCategorySearchKeywords,
  suggestMajorityPaidTier,
} from "@/lib/importer/content-importer";
import { recordAuditLog } from "@/lib/security/audit";

const BulkImportSchema = z.object({
  targetScope: z.enum(["SINGLE_CATEGORY", "ALL_CATEGORIES"]).default("SINGLE_CATEGORY"),
  categoryId: z.string().optional().or(z.literal("")),
  mode: z.enum(["PORNHUB", "XVIDEOS", "BOTH", "FEED_URL", "URL_LIST"]).default("BOTH"),
  customKeyword: z.string().max(80).optional(),
  pageStart: z.number().int().min(1).default(1),
  feedUrl: z.string().url().optional().or(z.literal("")),
  urlsText: z.string().optional(),
  producerName: z.string().min(2).max(120).default("Noirvé Partner Network"),
  rightsHolderName: z.string().min(2).max(120).default("Licensed Webmaster Network"),
  licenseType: z.enum(["OWNED", "LICENSED", "API_PARTNER"]).default("API_PARTNER"),
  licenseDocumentRef: z.string().min(4).max(300).default("REF-WEBMASTER-PARTNER-AGREEMENT-2026"),
  tierStrategy: z
    .enum(["AUTO_80_PAID", "ALL_BASIC", "ALL_PREMIUM", "ALL_VIP", "ALL_FREE"])
    .default("AUTO_80_PAID"),
  maxItems: z.number().int().min(1).max(1000).default(1000),
  confirm18PlusAndAuthorized: z.literal(true, {
    errorMap: () => ({
      message: "Confirmação obrigatória de maioridade (18+) e autorização de licenciamento.",
    }),
  }),
});

interface ParsedBulkItem {
  title: string;
  description: string;
  thumbnailUrl: string;
  embedUrl: string;
  durationSeconds: number;
  externalVideoId: string;
  tags: string[];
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
    // ignore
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
      const embedUrl = String(entry.embedUrl || toOfficialEmbed(url) || url);
      if (!embedUrl) continue;
      items.push({
        title: String(entry.title || "Vídeo Licenciado").slice(0, 160),
        description: String(entry.description || "").slice(0, 1000),
        thumbnailUrl: String(entry.thumbnail || entry.thumbnailUrl || "/api/thumbnails/velvet-midnight"),
        embedUrl,
        durationSeconds: Number(entry.durationSeconds || entry.duration || 600),
        externalVideoId: embedUrl,
        tags: ["feed", "licensed"],
      });
    }
    return items;
  }

  // XML / RSS feed oficial
  const itemMatches = raw.matchAll(/<item>([\s\S]*?)<\/item>/gi);
  for (const m of itemMatches) {
    if (items.length >= maxItems) break;
    const block = m[1];
    const getTag = (tag: string) => {
      const rx = new RegExp(
        `<${tag}[^>]*>(?:<!\\[CDATA\\[)?([\\s\\S]*?)(?:\\]\\]>)?<\\/${tag}>`,
        "i"
      );
      return rx.exec(block)?.[1]?.trim() || "";
    };
    const link = getTag("link");
    const embedUrl = toOfficialEmbed(link) || link;
    const title = getTag("title");
    if (!title || !embedUrl) continue;
    const thumbMatch = /url=["']([^"']+\.(?:jpg|jpeg|png|webp)[^"']*)["']/i.exec(block);
    items.push({
      title: title.slice(0, 160),
      description: getTag("description").slice(0, 1000),
      thumbnailUrl: thumbMatch?.[1] || "/api/thumbnails/velvet-midnight",
      embedUrl,
      durationSeconds: 720,
      externalVideoId: embedUrl,
      tags: ["rss", "licensed"],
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
      { error: parsed.error.issues[0]?.message || "Dados inválidos para importação." },
      { status: 400 }
    );
  }

  const data = parsed.data;

  // Determina lista de categorias a processar
  let targetCategories: Array<{ id: string; name: string; slug: string }> = [];

  if (data.targetScope === "ALL_CATEGORIES") {
    targetCategories = await prisma.category.findMany({
      orderBy: { sortOrder: "asc" },
      select: { id: true, name: true, slug: true },
    });
    if (targetCategories.length === 0) {
      return NextResponse.json(
        { error: "Nenhuma categoria cadastrada no sistema para importar." },
        { status: 400 }
      );
    }
  } else {
    if (!data.categoryId) {
      return NextResponse.json(
        { error: "Selecione uma categoria de destino ou marque para importar em todas." },
        { status: 400 }
      );
    }
    const cat = await prisma.category.findUnique({
      where: { id: data.categoryId },
      select: { id: true, name: true, slug: true },
    });
    if (!cat) {
      return NextResponse.json({ error: "Categoria selecionada não encontrada." }, { status: 404 });
    }
    targetCategories = [cat];
  }

  let totalCreatedCount = 0;
  const categorySummary: Array<{ category: string; importedCount: number; platform: string }> = [];
  const baseTs = Date.now().toString(36);
  const now = new Date();

  // Itera por cada categoria
  for (const category of targetCategories) {
    let itemsToImport: ParsedBulkItem[] = [];

    if (data.mode === "PORNHUB" || data.mode === "XVIDEOS" || data.mode === "BOTH") {
      const keyword =
        data.customKeyword?.trim() || getCategorySearchKeywords(category.slug, category.name);

      const extracted = await extractCombinedCategoryVideos(
        keyword,
        data.maxItems,
        data.mode as "PORNHUB" | "XVIDEOS" | "BOTH",
        data.pageStart
      );

      itemsToImport = extracted.map((ex) => ({
        title: ex.title,
        description: ex.description,
        thumbnailUrl: ex.thumbnailUrl,
        embedUrl: ex.embedUrl,
        durationSeconds: ex.durationSeconds,
        externalVideoId: ex.embedUrl,
        tags: [category.slug, ex.originPlatform, ...ex.tags],
      }));
    } else if (data.mode === "FEED_URL") {
      if (!data.feedUrl) {
        return NextResponse.json({ error: "Informe a URL do Feed/API oficial." }, { status: 400 });
      }
      const u = new URL(data.feedUrl);
      const host = u.hostname.toLowerCase();
      if (
        host === "localhost" ||
        host === "127.0.0.1" ||
        host.startsWith("10.") ||
        host.startsWith("192.168.")
      ) {
        return NextResponse.json({ error: "Host interno não permitido." }, { status: 400 });
      }

      const res = await fetch(data.feedUrl, {
        headers: { "User-Agent": "NoirvePartnerFeedImporter/1.0" },
      }).catch(() => null);

      if (!res || !res.ok) {
        return NextResponse.json(
          { error: "Não foi possível conectar ao Feed/API informado." },
          { status: 400 }
        );
      }

      const ct = res.headers.get("content-type") || "";
      const text = await res.text();
      itemsToImport = parseRssOrJsonFeed(text, ct, data.maxItems);
    } else if (data.mode === "URL_LIST") {
      const lines = (data.urlsText || "")
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean)
        .slice(0, data.maxItems);

      itemsToImport = lines.map((line, idx) => {
        const [urlPart, customTitle] = line.split("|").map((s) => s.trim());
        const embedUrl = toOfficialEmbed(urlPart) || urlPart;
        return {
          title: customTitle || `${category.name} — Título #${idx + 1}`,
          description: `Conteúdo licenciado importado em lote para ${category.name}.`,
          thumbnailUrl: "/api/thumbnails/velvet-midnight",
          embedUrl,
          durationSeconds: 720,
          externalVideoId: embedUrl,
          tags: [category.slug, "manual-list"],
        };
      });
    }

    // Deduplica apenas consultando os itens candidatos no banco
    const candidateEmbeds = itemsToImport.map((it) => it.embedUrl).filter(Boolean);
    const existingInDb =
      candidateEmbeds.length > 0
        ? await prisma.video.findMany({
            where: { externalVideoId: { in: candidateEmbeds } },
            select: { externalVideoId: true },
          })
        : [];
    const existingSet = new Set(existingInDb.map((v) => v.externalVideoId));

    // Filtra itens já existentes
    const newItems = itemsToImport.filter((it) => !existingSet.has(it.externalVideoId));
    let createdForThisCat = 0;

    // Inserção com controle de concorrência suave e isolamento de erros
    const chunkSize = 10;
    for (let c = 0; c < newItems.length; c += chunkSize) {
      const chunk = newItems.slice(c, c + chunkSize);
      await Promise.all(
        chunk.map(async (item, chunkIdx) => {
          const globalIdx = c + chunkIdx;
          const requiredTier =
            data.tierStrategy === "AUTO_80_PAID"
              ? suggestMajorityPaidTier(globalIdx)
              : data.tierStrategy === "ALL_BASIC"
              ? "BASIC"
              : data.tierStrategy === "ALL_PREMIUM"
              ? "PREMIUM"
              : data.tierStrategy === "ALL_VIP"
              ? "VIP"
              : "FREE";

          const slugBase = item.title
            .toLowerCase()
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/(^-|-$)/g, "")
            .slice(0, 42);

          const uniqueSlug = `${slugBase || "video"}-${category.slug}-${baseTs}-${Math.random().toString(36).slice(2, 7)}`;

          try {
            await prisma.video.create({
              data: {
                slug: uniqueSlug,
                title: item.title,
                description: item.description,
                categoryId: category.id,
                tagsJson: JSON.stringify(item.tags || [category.slug]),
                thumbnailUrl: item.thumbnailUrl,
                storageProvider: "embed",
                externalVideoId: item.embedUrl,
                durationSeconds: item.durationSeconds,
                resolution: "1080p",
                producerName: data.producerName,
                requiredTier,
                isFeatured: globalIdx % 4 === 0,
                isExclusive: requiredTier === "PREMIUM" || requiredTier === "VIP",
                status: "PUBLISHED",
                publishedAt: now,
              },
            });
            createdForThisCat++;
          } catch {
            // Ignora erro de slug duplicado ou conflito de chave
          }
        })
      );
    }

    totalCreatedCount += createdForThisCat;
    categorySummary.push({
      category: category.name,
      importedCount: createdForThisCat,
      platform: data.mode,
    });
  }

  await recordAuditLog({
    actorUserId: user!.id,
    action: "BULK_CATEGORY_IMPORT",
    targetType: data.targetScope === "ALL_CATEGORIES" ? "AllCategories" : "Category",
    targetId: data.categoryId || "all",
    details: {
      totalCreatedCount,
      targetScope: data.targetScope,
      mode: data.mode,
      maxItems: data.maxItems,
      categorySummary,
      licenseDocumentRef: data.licenseDocumentRef,
    },
  });

  return NextResponse.json({
    ok: true,
    createdCount: totalCreatedCount,
    categoriesCount: targetCategories.length,
    categorySummary,
  });
}
