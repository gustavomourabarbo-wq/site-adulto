import fs from "node:fs";
import path from "node:path";

const categoryCountsRaw = JSON.parse(
  fs.readFileSync(path.join(__dirname, "../../../category-counts.json"), "utf-8")
);

const SAMPLE_THUMBS = [
  "https://images.unsplash.com/photo-1518199266791-5375a83190b7?w=800&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=800&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1517841905240-472988babdf9?w=800&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=800&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=800&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1529626455594-4ff0802cfb7e?w=800&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1508214751196-bcfd4ca60f91?w=800&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1502685104226-ee32379fefbe?w=800&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=800&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1488426862026-3ee34a7d66df?w=800&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=800&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1521737604893-d14cc237f11d?w=800&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1531746020798-e6953c6e8e04?w=800&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1516585427167-9f4af9627e6c?w=800&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1548142813-c348350df52b?w=800&auto=format&fit=crop&q=80",
];

const SAMPLE_EMBEDS = [
  "https://www.xvideos.com/embedframe/74201991",
  "https://www.xvideos.com/embedframe/73911202",
  "https://www.xvideos.com/embedframe/74188219",
  "https://www.xvideos.com/embedframe/73891004",
  "https://www.xvideos.com/embedframe/74012984",
  "https://www.xvideos.com/embedframe/73771923",
  "https://www.xvideos.com/embedframe/73650211",
  "https://www.xvideos.com/embedframe/74310928",
  "https://www.xvideos.com/embedframe/74099821",
  "https://www.xvideos.com/embedframe/73981023",
  "https://www.xvideos.com/embedframe/73872019",
  "https://www.xvideos.com/embedframe/74291884",
];

const TIERS = ["FREE", "BASIC", "PREMIUM", "VIP"];

const ACTION_DESCRIPTIONS = [
  "Sessão exclusiva em suíte de luxo com produção impecável.",
  "Encontro intimista e apaixonado gravado em alta definição 4K.",
  "Momento intenso sem filtros com foco em cada detalhe de prazer.",
  "Produção VIP com iluminação cinematográfica e som estéreo.",
  "Cena arrebatadora com desempenho autêntico e sem cortes.",
  "Clube exclusivo NOIRVÉ com visualização em ultra resolução.",
];

export function generateCategoryVideos() {
  const videos = [];
  let videoId = 1;

  // Para as top 50 categorias, gera 2 a 3 vídeos ricos
  const topCategories = categoryCountsRaw.slice(0, 50);

  for (const cat of topCategories) {
    const videoCount = 2;
    for (let i = 0; i < videoCount; i++) {
      const thumb = SAMPLE_THUMBS[(videoId + i) % SAMPLE_THUMBS.length];
      const embed = SAMPLE_EMBEDS[(videoId + i) % SAMPLE_EMBEDS.length];
      const tier = TIERS[(videoId + i) % TIERS.length];
      const action = ACTION_DESCRIPTIONS[(videoId + i) % ACTION_DESCRIPTIONS.length];
      const title = `${cat.name} Especial: ${i === 0 ? "Sessão Completa 4K" : "Ato Intenso Exclusivo"}`;
      const slug = `${cat.slug}-${i === 0 ? "sessao-completa-4k" : "ato-intenso-exclusivo"}-${videoId}`;

      videos.push({
        id: `fb_gen_${videoId++}`,
        slug,
        title,
        description: `${cat.name} — ${action}`,
        categoryId: cat.id || `cat_${cat.slug}`,
        tagsJson: JSON.stringify([cat.slug, cat.name.toLowerCase(), "4k", "exclusivo"]),
        thumbnailUrl: thumb,
        previewUrl: null,
        storageProvider: "embed",
        externalVideoId: embed,
        durationSeconds: 900 + (videoId * 37) % 2100,
        resolution: (videoId % 2 === 0) ? "4K" : "1080p",
        producerName: "NOIRVÉ Originals",
        requiredTier: tier,
        isFeatured: videoId <= 12,
        isExclusive: videoId % 3 === 0,
        status: "PUBLISHED",
        viewsCount: 150000 + (videoId * 12345) % 850000,
        publishedAt: new Date(Date.now() - videoId * 3600_000 * 3),
        category: {
          id: cat.id || `cat_${cat.slug}`,
          name: cat.name,
          slug: cat.slug,
        },
      });
    }
  }

  return videos;
}
