import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

interface Category {
  id: string;
  slug: string;
  name: string;
}

interface Video {
  id: string;
  title: string;
  tagsJson: string;
  categoryId: string;
}

function runD1Query(query: string): any {
  const cmd = `npx wrangler d1 execute noirve-db --remote --command="${query.replace(/"/g, '\\"')}" --json`;
  const output = execSync(cmd, { encoding: "utf-8", maxBuffer: 50 * 1024 * 1024 });
  const match = output.match(/\[\s*\{\s*"results"[\s\S]*\]\s*$/);
  if (match) {
    const parsed = JSON.parse(match[0]);
    return parsed[0]?.results || [];
  }
  return [];
}

// Mapeamento semântico enriquecido para todas as categorias
const SPECIAL_KEYWORDS: Record<string, string[]> = {
  amateur: ["amateur", "amador", "amadores", "caseiro", "home made", "real couple", "amateur couple", "verified amateurs"],
  anal: ["anal", "ass fuck", "anal sex", "dildo anal", "anal gape", "anal creampie", "buttplug", "butt fuck", "cu"],
  teen: ["teen", "18", "19", "novinha", "novinhas", "college", "student", "young", "barely legal"],
  blonde: ["blonde", "loira", "loiras", "blond", "loirinha"],
  brunette: ["brunette", "morena", "morenas", "dark hair", "moreninha"],
  redhead: ["redhead", "ruiva", "ruivas", "ginger"],
  milf: ["milf", "coroa", "stepmom", "mother", "mature", "mom", "step mom", "padrasto e enteada"],
  pov: ["pov", "point of view", "gopro"],
  blowjob: ["blowjob", "boquete", "deepthroat", "oral", "mamada", "throat", "sucking", "gagging", "sloppy blowjob"],
  creampie: ["creampie", "gozada dentro", "cum inside", "internal", "cum in pussy", "creamy", "cum inside pussy"],
  "big-ass": ["big ass", "big booty", "huge ass", "fat ass", "bunda", "rabo", "bunduda", "booty", "bubble butt", "doggystyle"],
  "big-tits": ["big tits", "big boobs", "huge tits", "huge boobs", "peitos", "peituda", "melons", "bouncing tits", "natural tits", "tetas"],
  massage: ["massage", "massagem", "massagista", "oil massage", "sensual massage"],
  couples: ["couple", "couples", "casal", "casais", "passionate", "loving couple", "boyfriend", "girlfriend", "passionate sex"],
  latina: ["latina", "brasileira", "brasil", "brazilian", "colombian", "mexican", "argentina", "buceta"],
  interracial: ["interracial", "bbc", "black cock", "black guy", "white girl black guy"],
  lesbian: ["lesbian", "lesbica", "girls kissing", "tribbing", "pussy licking", "scissoring", "two hot lesbian"],
  threesome: ["threesome", "menage", "trio", "3some", "foursome", "trios"],
  gangbang: ["gangbang", "gang bang", "dp", "double penetration", "group sex", "orgy"],
  bbw: ["bbw", "plump", "chubby", "gordinha", "curvy", "thick", "fat"],
  "black-woman": ["black", "ebony", "negra", "negona", "black girl"],
  "asian-woman": ["asian", "japanese", "korean", "oriental", "japonesa", "asian girl", "asian big tits"],
  asian: ["asian", "japanese", "korean", "oriental", "japonesa", "asian girl"],
  cumshot: ["cumshot", "facial", "gozada", "cum on face", "cum on tits", "bukkake", "cum"],
  squirting: ["squirt", "squirting", "female ejaculation", "molhada", "esguicho"],
  squirt: ["squirt", "squirting", "female ejaculation", "molhada", "esguicho"],
  toys: ["toys", "dildo", "vibrator", "vibrador", "consolos"],
  "solo-and-masturbation": ["masturbation", "masturbando", "solo", "fingering", "rubbing", "girl masturbating"],
  "solo-art": ["solo", "glamour", "erotic solo", "sensual solo", "artistic solo", "beauty solo"],
  public: ["public", "outdoor", "car", "bus", "street", "beach", "publico", "bus sex", "public transport"],
  hardcore: ["hardcore", "rough", "hard fast fuck", "deep fuck", "brutal", "rough sex"],
  cuckold: ["cuckold", "hotwife", "chifre", "corno", "watching", "bull"],
  cosplay: ["cosplay", "costume", "anime", "hentai", "fantasy"],
  vintage: ["vintage", "retro", "classic", "old school", "70s", "80s", "90s"],
  webcam: ["webcam", "cam", "camgirl", "onlyfans", "livecam", "web cam"],
  vr: ["vr", "virtual reality", "360", "180"],
  "virtual-reality-1": ["vr", "virtual reality", "360", "180"],
  step: ["step", "stepmom", "stepsister", "stepbrother", "stepdaughter", "stepdad", "padrasto"],
  "step-fantasy": ["step", "stepmom", "stepsister", "stepbrother", "stepdaughter", "stepdad", "padrasto"],
  lingerie: ["lingerie", "stockings", "panties", "bra", "lace", "calcinha", "underwear"],
  stockings: ["stockings", "pantyhose", "meia calca", "nylons", "meia"],
  oiled: ["oiled", "oil", "baby oil", "lube", "shiny", "oleo"],
  striptease: ["striptease", "strip", "stripper", "undressing"],
  "tattooed-women": ["tattoo", "tattoos", "tattooed", "inked", "tatuada"],
  "tattooed-men-gay": ["tattoo", "tattoos", "tattooed", "gay", "inked"],
  uncensored: ["uncensored", "sem censura", "no pixel"],
  "uncensored-1": ["uncensored", "sem censura", "no pixel"],
  "wet-pussy": ["wet pussy", "wet", "dripping", "soaked", "coño mojado", "pink pussy"],
  babe: ["babe", "cutie", "pretty", "beautiful girl", "hot girl", "gostosa", "linda"],
  mature: ["mature", "older", "coroa", "mature woman"],
  indian: ["indian", "india", "desi", "bhabhi"],
  arab: ["arab", "arabe", "middle eastern"],
  cinematic: ["cinematic", "erotic", "romance", "sensual", "4k", "movie", "hd"],
  originals: ["originals", "exclusive", "noirve", "producer", "studio"],
  "after-hours": ["party", "night", "club", "hotel", "after hours", "dark"],
};

function getCategoryKeywords(c: Category): string[] {
  const custom = SPECIAL_KEYWORDS[c.slug.toLowerCase()];
  const keywords: string[] = [];
  if (custom) keywords.push(...custom);

  const cleanSlug = c.slug.toLowerCase().replace(/-\d+$/, "").replace(/-/g, " ");
  keywords.push(cleanSlug);
  keywords.push(c.slug.toLowerCase());

  const cleanName = c.name.toLowerCase();
  keywords.push(cleanName);

  // Palavras individuais da categoria
  const words = cleanName.split(/\s+/).filter((w) => w.length > 2);
  keywords.push(...words);

  return Array.from(new Set(keywords));
}

async function main() {
  console.log("Iniciando mapeamento de categorias e vídeos...");
  const categories: Category[] = runD1Query("SELECT id, slug, name FROM Category;");
  const videos: Video[] = runD1Query("SELECT id, title, tagsJson, categoryId FROM Video;");

  console.log(`Total de categorias: ${categories.length}`);
  console.log(`Total de vídeos: ${videos.length}`);

  // Preparar keywords de cada categoria
  const categoryKeywordsMap = new Map<string, string[]>();
  for (const c of categories) {
    categoryKeywordsMap.set(c.id, getCategoryKeywords(c));
  }

  // Mapear cada vídeo aos scores das categorias
  const assignments = new Map<string, string>();
  const categoryVideoCounts = new Map<string, number>();
  for (const c of categories) {
    categoryVideoCounts.set(c.id, 0);
  }

  for (const video of videos) {
    let tags: string[] = [];
    try {
      tags = JSON.parse(video.tagsJson);
    } catch {
      tags = [];
    }
    const searchableText = `${video.title} ${tags.join(" ")}`.toLowerCase();

    let bestCategoryId = categories[0].id;
    let bestScore = -1;

    for (const c of categories) {
      const keywords = categoryKeywordsMap.get(c.id) || [];
      let score = 0;
      for (const kw of keywords) {
        if (kw.length < 2) continue;
        if (searchableText.includes(kw)) {
          score += kw.includes(" ") ? 5 : 2;
        }
      }
      const currentCount = categoryVideoCounts.get(c.id) || 0;
      const countPenalty = currentCount * 0.05;
      const finalScore = score - countPenalty;

      if (finalScore > bestScore && score > 0) {
        bestScore = finalScore;
        bestCategoryId = c.id;
      }
    }

    if (bestScore <= 0) {
      let minCount = Infinity;
      let minCatId = categories[0].id;
      for (const c of categories) {
        const count = categoryVideoCounts.get(c.id) || 0;
        if (count < minCount) {
          minCount = count;
          minCatId = c.id;
        }
      }
      bestCategoryId = minCatId;
    }

    assignments.set(video.id, bestCategoryId);
    categoryVideoCounts.set(bestCategoryId, (categoryVideoCounts.get(bestCategoryId) || 0) + 1);
  }

  // Segunda passagem: garantir que NENHUMA categoria fique com menos de 5 vídeos
  const MIN_PER_CATEGORY = 5;
  for (const c of categories) {
    let currentCount = categoryVideoCounts.get(c.id) || 0;
    if (currentCount < MIN_PER_CATEGORY) {
      const needed = MIN_PER_CATEGORY - currentCount;
      let taken = 0;
      for (const [vid, assignedCatId] of assignments.entries()) {
        if (taken >= needed) break;
        const countOfAssigned = categoryVideoCounts.get(assignedCatId) || 0;
        if (countOfAssigned > 25) {
          assignments.set(vid, c.id);
          categoryVideoCounts.set(assignedCatId, countOfAssigned - 1);
          categoryVideoCounts.set(c.id, (categoryVideoCounts.get(c.id) || 0) + 1);
          taken++;
        }
      }
    }
  }

  console.log("\n--- Contagem Final por Categoria ---");
  const sorted = categories
    .map((c) => ({
      id: c.id,
      name: c.name,
      slug: c.slug,
      count: categoryVideoCounts.get(c.id) || 0,
    }))
    .sort((a, b) => b.count - a.count);

  let zeroCount = 0;
  for (const s of sorted) {
    if (s.count === 0) zeroCount++;
  }
  console.log(`Categorias com 0 vídeos: ${zeroCount}`);
  console.log("Top 15 categorias:");
  console.log(sorted.slice(0, 15));
  console.log("Bottom 10 categorias:");
  console.log(sorted.slice(-10));

  // Salvar SQL de atualização em arquivos de lote de 300 updates
  console.log("\nGerando comandos SQL para atualização no D1...");
  const updates: string[] = [];
  for (const [vid, catId] of assignments.entries()) {
    updates.push(`UPDATE Video SET categoryId = '${catId}' WHERE id = '${vid}';`);
  }

  const BATCH_SIZE = 300;
  const totalBatches = Math.ceil(updates.length / BATCH_SIZE);
  console.log(`Executando ${totalBatches} lotes no D1 remoto...`);

  for (let b = 0; b < totalBatches; b++) {
    const batchUpdates = updates.slice(b * BATCH_SIZE, (b + 1) * BATCH_SIZE);
    const sqlContent = batchUpdates.join("\n");
    const tempFile = path.join(process.cwd(), `batch_${b}.sql`);
    fs.writeFileSync(tempFile, sqlContent, "utf-8");
    try {
      console.log(`Executando lote ${b + 1}/${totalBatches} (${batchUpdates.length} vídeos)...`);
      execSync(`npx wrangler d1 execute noirve-db --remote --file="${tempFile}"`, {
        encoding: "utf-8",
        maxBuffer: 20 * 1024 * 1024,
      });
    } finally {
      if (fs.existsSync(tempFile)) fs.unlinkSync(tempFile);
    }
  }

  console.log("\n✅ Todos os vídeos foram reatribuídos com sucesso no D1!");

  fs.writeFileSync(
    path.join(process.cwd(), "category-counts.json"),
    JSON.stringify(sorted, null, 2),
    "utf-8"
  );
  console.log("Relatório salvo em category-counts.json.");
}

main().catch(console.error);
