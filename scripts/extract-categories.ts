import { PrismaClient } from "@prisma/client";
import {
  extractCombinedCategoryVideos,
  getCategorySearchKeywords,
  suggestMajorityPaidTier,
} from "../src/lib/importer/content-importer";

const prisma = new PrismaClient();

function parseArgs(): {
  all: boolean;
  categorySlug?: string;
  limit: number;
  source: "PORNHUB" | "XVIDEOS" | "BOTH";
  strategy: "AUTO_80_PAID" | "ALL_BASIC" | "ALL_PREMIUM" | "ALL_VIP" | "ALL_FREE";
} {
  const args = process.argv.slice(2);
  let all = false;
  let categorySlug: string | undefined;
  let limit = 1000;
  let source: "PORNHUB" | "XVIDEOS" | "BOTH" = "BOTH";
  let strategy: "AUTO_80_PAID" | "ALL_BASIC" | "ALL_PREMIUM" | "ALL_VIP" | "ALL_FREE" =
    "AUTO_80_PAID";

  for (let i = 0; i < args.length; i++) {
    const a = args[i].toLowerCase();
    if (a === "--all" || a === "-a") {
      all = true;
    } else if (a === "--category" || a === "-c") {
      categorySlug = args[++i];
    } else if (a === "--limit" || a === "-l") {
      const parsed = parseInt(args[++i], 10);
      if (!isNaN(parsed) && parsed > 0) limit = Math.min(parsed, 1000);
    } else if (a === "--source" || a === "-s") {
      const src = args[++i]?.toUpperCase();
      if (src === "PORNHUB" || src === "XVIDEOS" || src === "BOTH") {
        source = src;
      }
    } else if (a === "--strategy") {
      const strat = args[++i]?.toUpperCase();
      if (
        strat === "AUTO_80_PAID" ||
        strat === "ALL_BASIC" ||
        strat === "ALL_PREMIUM" ||
        strat === "ALL_VIP" ||
        strat === "ALL_FREE"
      ) {
        strategy = strat as typeof strategy;
      }
    }
  }

  // Se nenhum argumento for passado, default é extrair para todas as categorias
  if (!all && !categorySlug) {
    all = true;
  }

  return { all, categorySlug, limit, source, strategy };
}

async function main() {
  const options = parseArgs();
  console.log("=================================================================");
  console.log("🚀 NOIRVÉ — EXTRATOR MASSIVO DE VÍDEOS (PORNHUB & XVIDEOS)");
  console.log(`   Fonte: ${options.source} | Limite por Categoria: até ${options.limit}`);
  console.log(`   Estratégia de Tier: ${options.strategy}`);
  console.log("=================================================================\n");

  const categories = await prisma.category.findMany({
    orderBy: { sortOrder: "asc" },
  });

  if (categories.length === 0) {
    console.error("❌ Nenhuma categoria encontrada no banco. Execute `npm run db:seed` primeiro.");
    process.exit(1);
  }

  const targetCategories = options.all
    ? categories
    : categories.filter(
        (c) =>
          c.slug.toLowerCase() === options.categorySlug?.toLowerCase() ||
          c.id === options.categorySlug
      );

  if (targetCategories.length === 0) {
    console.error(`❌ Categoria '${options.categorySlug}' não encontrada no banco.`);
    console.log("Categorias disponíveis:");
    categories.forEach((c) => console.log(` - ${c.name} (slug: ${c.slug})`));
    process.exit(1);
  }

  // Carrega IDs já cadastrados para evitar duplicatas
  const existingVideos = await prisma.video.findMany({
    select: { externalVideoId: true },
  });
  const existingSet = new Set(existingVideos.map((v) => v.externalVideoId));
  console.log(`📦 Vídeos já existentes no banco: ${existingSet.size}\n`);

  let grandTotalCreated = 0;
  const baseTs = Date.now().toString(36);
  const now = new Date();

  for (const cat of targetCategories) {
    console.log(`-----------------------------------------------------------------`);
    console.log(`🔍 Processando Categoria: ${cat.name} (${cat.slug})`);
    const keyword = getCategorySearchKeywords(cat.slug, cat.name);
    console.log(`   Palavra-chave de busca: '${keyword}'`);

    let progressLast = 0;
    const extracted = await extractCombinedCategoryVideos(
      keyword,
      options.limit,
      options.source,
      1,
      (count: number) => {
        if (count - progressLast >= 50 || count === options.limit) {
          process.stdout.write(`\r   📥 Extraídos da rede: ${count}/${options.limit}...`);
          progressLast = count;
        }
      }
    );
    console.log(`\n   ✓ Extração concluída: ${extracted.length} vídeos obtidos.`);

    const newItems = extracted.filter((item) => !existingSet.has(item.embedUrl));
    console.log(`   ✨ Novos vídeos não duplicados para inserir: ${newItems.length}`);

    if (newItems.length === 0) {
      console.log(`   ℹ️ Todos os vídeos já existiam no banco para esta categoria.\n`);
      continue;
    }

    let createdCount = 0;
    const chunkSize = 25;
    for (let i = 0; i < newItems.length; i += chunkSize) {
      const chunk = newItems.slice(i, i + chunkSize);
      await Promise.all(
        chunk.map(async (item, chunkIdx) => {
          const globalIdx = i + chunkIdx;
          const requiredTier =
            options.strategy === "AUTO_80_PAID"
              ? suggestMajorityPaidTier(globalIdx)
              : options.strategy === "ALL_BASIC"
              ? "BASIC"
              : options.strategy === "ALL_PREMIUM"
              ? "PREMIUM"
              : options.strategy === "ALL_VIP"
              ? "VIP"
              : "FREE";

          const slugBase = item.title
            .toLowerCase()
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/(^-|-$)/g, "")
            .slice(0, 42);

          const uniqueSlug = `${slugBase || "video"}-${cat.slug}-${baseTs}-${Math.random().toString(36).slice(2, 7)}`;

          await prisma.video.create({
            data: {
              slug: uniqueSlug,
              title: item.title,
              description: item.description,
              categoryId: cat.id,
              tagsJson: JSON.stringify([cat.slug, item.originPlatform, ...item.tags]),
              thumbnailUrl: item.thumbnailUrl,
              storageProvider: "embed",
              externalVideoId: item.embedUrl,
              durationSeconds: item.durationSeconds,
              resolution: "1080p",
              producerName: "Noirvé Partner Network",
              requiredTier,
              isFeatured: globalIdx < 3,
              isExclusive: requiredTier === "PREMIUM" || requiredTier === "VIP",
              status: "PUBLISHED",
              publishedAt: now,
            },
          });

          existingSet.add(item.embedUrl);
          createdCount++;
        })
      );
    }

    grandTotalCreated += createdCount;
    console.log(`   ✅ Inseridos no banco com sucesso: +${createdCount} vídeos para '${cat.name}'.\n`);
  }

  console.log("=================================================================");
  console.log(`🎉 EXTRAÇÃO FINALIZADA COM SUCESSO!`);
  console.log(`   Total Geral de Vídeos Inseridos: ${grandTotalCreated}`);
  console.log(`   Categorias processadas: ${targetCategories.length}`);
  console.log("=================================================================");
}

main()
  .catch((e) => {
    console.error("Erro fatal na extração:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
