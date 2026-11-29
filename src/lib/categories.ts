/**
 * Mapeamento e normalização de slugs e aliases de categorias (Português <-> Slug do Banco D1)
 */
export const CATEGORY_SLUG_ALIASES: Record<string, string> = {
  // Português para slug canônico no D1
  amador: "amateur",
  casais: "couples",
  novinhas: "teen",
  novinha: "teen",
  loiras: "blonde",
  loira: "blonde",
  morenas: "brunette",
  morena: "brunette",
  ruivas: "redhead",
  ruiva: "redhead",
  massagem: "massage",
  "se-masturbando": "solo-and-masturbation",
  masturbacao: "solo-and-masturbation",
  "sexo-gostoso": "originals",
  peitudas: "big-tits",
  peituda: "big-tits",
  bundudas: "big-ass",
  bunduda: "big-ass",
  boquete: "blowjob",
  gozada: "cumshot",
  menage: "threesome",
  trio: "threesome",
  trios: "threesome",
  lesbicas: "lesbian",
  lesbica: "lesbian",
  trans: "transgender",
  travesti: "transgender",
  coroa: "milf",
  coroas: "milf",
  brasil: "latina",
  brasileiras: "latina",
  brasileira: "latina",
};

export function resolveCategorySlug(rawSlug: string): string {
  const clean = rawSlug.trim().toLowerCase();
  return CATEGORY_SLUG_ALIASES[clean] || clean;
}
