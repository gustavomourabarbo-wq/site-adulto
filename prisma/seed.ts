import { PrismaClient } from "@prisma/client";
import { hashPassword } from "../src/lib/security/crypto";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding NOIRVÉ database...");

  // 1. Plans (BASIC $9.90, PREMIUM $19.90, VIP $29.90)
  const plans = [
    {
      slug: "basic",
      name: "BASIC",
      description: "Acesso essencial ao catálogo selecionado em Full HD 1080p.",
      monthlyPriceCents: 990,
      annualPriceCents: 9900, // 2 meses grátis no plano anual
      currency: "USD",
      tierLevel: 1,
      trialDays: 0,
      sortOrder: 1,
      featuresJson: JSON.stringify([
        "Catálogo Basic em Full HD 1080p",
        "Streaming HLS adaptativo com URLs protegidas",
        "Histórico de visualização sincronizado",
        "Suporte multi-dispositivo (1 tela)",
      ]),
    },
    {
      slug: "premium",
      name: "PREMIUM",
      description: "Experiência completa com lançamentos semanais, séries exclusivas e 4K.",
      monthlyPriceCents: 1990,
      annualPriceCents: 19900,
      currency: "USD",
      tierLevel: 2,
      trialDays: 0,
      sortOrder: 2,
      featuresJson: JSON.stringify([
        "Todo o catálogo Basic + lançamentos Premium",
        "Qualidade Ultra HD 4K quando disponível",
        "Acesso antecipado a coleções exclusivas",
        "Até 2 telas simultâneas",
      ]),
    },
    {
      slug: "vip",
      name: "VIP",
      description: "Coleção Noirvé Originals completa, bastidores, 4K HDR e prioridade.",
      monthlyPriceCents: 2990,
      annualPriceCents: 29900,
      currency: "USD",
      tierLevel: 3,
      trialDays: 0,
      sortOrder: 3,
      featuresJson: JSON.stringify([
        "Acesso total irrestrito (Basic + Premium + VIP Originals)",
        "Ultra HD 4K sem limites de bitrate",
        "Bastidores e versões estendidas do diretor",
        "Até 4 telas simultâneas + suporte prioritário",
      ]),
    },
  ];

  for (const plan of plans) {
    await prisma.plan.upsert({
      where: { slug: plan.slug },
      update: plan,
      create: plan,
    });
  }

  // 2. Categories
  const categories = [
    { slug: "originals", name: "Noirvé Originals", description: "Produções autorais em cinema 4K", sortOrder: 1 },
    { slug: "cinematic", name: "Cinematográfico", description: "Narrativas íntimas com direção de arte", sortOrder: 2 },
    { slug: "after-hours", name: "After Hours", description: "Ensaios noturnos e atmosfera urbana", sortOrder: 3 },
    { slug: "couples", name: "Casais", description: "Conexão autêntica e química real", sortOrder: 4 },
    { slug: "solo-art", name: "Solo & Estética", description: "Iluminação editorial e retratos", sortOrder: 5 },
    { slug: "backstage", name: "Bastidores VIP", description: "Making-of e entrevistas exclusivas", sortOrder: 6 },
  ];

  const categoryMap: Record<string, string> = {};
  for (const cat of categories) {
    const record = await prisma.category.upsert({
      where: { slug: cat.slug },
      update: cat,
      create: cat,
    });
    categoryMap[cat.slug] = record.id;
  }

  // 3. Videos (catálogo inicial demonstrativo com diferentes níveis de acesso)
  const videos = [
    {
      slug: "velvet-midnight-pilot",
      title: "Velvet Midnight — Episódio Piloto",
      description:
        "Produção autoral filmada em 4K com estética neo-noir. Prévia aberta para visitantes e usuários gratuitos.",
      categoryId: categoryMap["originals"],
      tagsJson: JSON.stringify(["neo-noir", "4k", "original", "estreia"]),
      thumbnailUrl: "/api/thumbnails/velvet-midnight",
      storageProvider: "local",
      externalVideoId: "demo-velvet-midnight",
      durationSeconds: 740,
      resolution: "4K",
      producerName: "Noirvé Studios",
      requiredTier: "FREE",
      isFeatured: true,
      isExclusive: false,
      status: "PUBLISHED",
      viewsCount: 14820,
      publishedAt: new Date(Date.now() - 86400_000 * 5),
    },
    {
      slug: "crimson-suite-paris",
      title: "Suíte Carmesim: Noite em Paris",
      description:
        "Fotografia intimista em hotel histórico parisiense. Disponível para assinantes Basic, Premium e VIP.",
      categoryId: categoryMap["cinematic"],
      tagsJson: JSON.stringify(["paris", "cinematografico", "romance"]),
      thumbnailUrl: "/api/thumbnails/crimson-suite",
      storageProvider: "local",
      externalVideoId: "demo-crimson-suite",
      durationSeconds: 1320,
      resolution: "1080p",
      producerName: "Atelier Lumière",
      requiredTier: "BASIC",
      isFeatured: true,
      isExclusive: false,
      status: "PUBLISHED",
      viewsCount: 9540,
      publishedAt: new Date(Date.now() - 86400_000 * 4),
    },
    {
      slug: "obsidian-penthouse",
      title: "Obsidian Penthouse — Ato II",
      description:
        "Segundo capítulo da série exclusiva em cobertura panorâmica. Requer assinatura Premium ou VIP.",
      categoryId: categoryMap["after-hours"],
      tagsJson: JSON.stringify(["exclusivo", "penthouse", "4k"]),
      thumbnailUrl: "/api/thumbnails/obsidian-penthouse",
      storageProvider: "local",
      externalVideoId: "demo-obsidian-penthouse",
      durationSeconds: 1860,
      resolution: "4K",
      producerName: "Noirvé Studios",
      requiredTier: "PREMIUM",
      isFeatured: true,
      isExclusive: true,
      status: "PUBLISHED",
      viewsCount: 18310,
      publishedAt: new Date(Date.now() - 86400_000 * 3),
    },
    {
      slug: "duet-in-violet",
      title: "Dueto em Violeta",
      description:
        "Química e direção de arte em estúdio com iluminação roxa e vermelha. Catálogo Premium.",
      categoryId: categoryMap["couples"],
      tagsJson: JSON.stringify(["casais", "estetica", "4k"]),
      thumbnailUrl: "/api/thumbnails/duet-violet",
      storageProvider: "local",
      externalVideoId: "demo-duet-violet",
      durationSeconds: 1540,
      resolution: "4K",
      producerName: "Velvet House",
      requiredTier: "PREMIUM",
      isFeatured: false,
      isExclusive: true,
      status: "PUBLISHED",
      viewsCount: 7210,
      publishedAt: new Date(Date.now() - 86400_000 * 2),
    },
    {
      slug: "nocturne-directors-cut",
      title: "Nocturne: Corte do Diretor (VIP)",
      description:
        "Versão estendida sem cortes e bastidores comentados exclusivos para membros VIP.",
      categoryId: categoryMap["backstage"],
      tagsJson: JSON.stringify(["vip", "directors-cut", "bastidores", "4k"]),
      thumbnailUrl: "/api/thumbnails/nocturne-vip",
      storageProvider: "local",
      externalVideoId: "demo-nocturne-vip",
      durationSeconds: 2490,
      resolution: "4K",
      producerName: "Noirvé Studios",
      requiredTier: "VIP",
      isFeatured: true,
      isExclusive: true,
      status: "PUBLISHED",
      viewsCount: 11290,
      publishedAt: new Date(Date.now() - 86400_000 * 1),
    },
    {
      slug: "silk-and-shadow-solo",
      title: "Seda & Sombra — Ensaio Aberto",
      description:
        "Ensaio artístico liberado para usuários gratuitos cadastrados conhecerem a curadoria da plataforma.",
      categoryId: categoryMap["solo-art"],
      tagsJson: JSON.stringify(["solo", "arte", "gratuito"]),
      thumbnailUrl: "/api/thumbnails/silk-shadow",
      storageProvider: "local",
      externalVideoId: "demo-silk-shadow",
      durationSeconds: 580,
      resolution: "1080p",
      producerName: "Studio Noir",
      requiredTier: "FREE",
      isFeatured: false,
      isExclusive: false,
      status: "PUBLISHED",
      viewsCount: 6430,
      publishedAt: new Date(),
    },
  ];

  for (const video of videos) {
    await prisma.video.upsert({
      where: { slug: video.slug },
      update: video,
      create: video,
    });
  }

  // 4. Coupon
  await prisma.coupon.upsert({
    where: { code: "NOIRVE20" },
    update: {},
    create: {
      code: "NOIRVE20",
      discountPercent: 20,
      maxUses: 500,
      isActive: true,
    },
  });

  // 5. Default Users (Admin + Free Demo User)
  const adminPass = await hashPassword("AdminNoirve!2026");
  await prisma.user.upsert({
    where: { email: "admin@noirve.local" },
    update: {},
    create: {
      email: "admin@noirve.local",
      passwordHash: adminPass,
      displayName: "Administrador Noirvé",
      role: "ADMIN",
      emailVerifiedAt: new Date(),
      ageVerifiedAt: new Date(),
    },
  });

  const userPass = await hashPassword("UserNoirve!2026");
  await prisma.user.upsert({
    where: { email: "membro@noirve.local" },
    update: {},
    create: {
      email: "membro@noirve.local",
      passwordHash: userPass,
      displayName: "Membro Demo",
      role: "FREE",
      emailVerifiedAt: new Date(),
      ageVerifiedAt: new Date(),
    },
  });

  // 6. Site Settings
  const settings = [
    { key: "site_name", value: "NOIRVÉ" },
    { key: "support_email", value: "compliance@noirve.example.com" },
    { key: "age_gate_enabled", value: "true" },
    { key: "active_payment_gateway", value: "sandbox" },
  ];
  for (const s of settings) {
    await prisma.siteSetting.upsert({
      where: { key: s.key },
      update: { value: s.value },
      create: s,
    });
  }

  console.log("Seed completed successfully.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
