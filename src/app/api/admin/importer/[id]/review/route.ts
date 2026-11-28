import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/admin-guard";
import { encryptSensitiveText } from "@/lib/security/crypto";
import { recordAuditLog } from "@/lib/security/audit";
import { suggestMajorityPaidTier } from "@/lib/importer/content-importer";

const ReviewSchema = z.object({
  decision: z.enum(["APPROVE", "REJECT"]),
  categoryId: z.string().optional(),
  requiredTier: z.enum(["AUTO", "FREE", "BASIC", "PREMIUM", "VIP"]).default("AUTO"),
  embedUrl: z.string().url().optional().or(z.literal("")),
  rejectionReason: z.string().optional(),
  performerStageName: z.string().optional(),
  performerLegalName: z.string().optional(),
  recordReference2257: z.string().optional(),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { user, error } = await requireAdmin();
  if (error) return error;

  const { id } = await context.params;
  const job = await prisma.contentImportJob.findUnique({ where: { id } });
  if (!job) {
    return NextResponse.json({ error: "Importação não encontrada." }, { status: 404 });
  }
  if (job.status !== "PENDING_REVIEW") {
    return NextResponse.json({ error: "Este item já foi revisado." }, { status: 400 });
  }

  const body = await req.json().catch(() => ({}));
  const parsed = ReviewSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Dados de revisão inválidos." }, { status: 400 });
  }

  if (parsed.data.decision === "REJECT") {
    const rejected = await prisma.contentImportJob.update({
      where: { id },
      data: {
        status: "REJECTED",
        rightsVerifiedByAdminId: user!.id,
        rightsVerifiedAt: new Date(),
        rejectionReason: parsed.data.rejectionReason || "Documentação de licença insuficiente.",
      },
    });
    return NextResponse.json({ job: rejected });
  }

  let categoryId = parsed.data.categoryId;
  if (!categoryId) {
    const defaultCat = await prisma.category.findFirst({ orderBy: { sortOrder: "asc" } });
    if (!defaultCat) {
      return NextResponse.json({ error: "Nenhuma categoria cadastrada." }, { status: 400 });
    }
    categoryId = defaultCat.id;
  }

  const slug = `${job.extractedTitle
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")}-${Date.now().toString(36)}`;

  const resolvedTier =
    parsed.data.requiredTier === "AUTO"
      ? suggestMajorityPaidTier()
      : parsed.data.requiredTier;

  let embedUrl = parsed.data.embedUrl || "";
  if (!embedUrl && job.sourceUrl) {
    try {
      const u = new URL(job.sourceUrl);
      if (u.hostname.includes("xvideos.com")) {
        const m = /\/video\.?([a-z0-9]+)/i.exec(u.pathname);
        if (m?.[1]) embedUrl = `https://www.xvideos.com/embedframe/${m[1]}`;
      } else if (u.hostname.includes("pornhub.com")) {
        const vk = u.searchParams.get("viewkey");
        if (vk) embedUrl = `https://www.pornhub.com/embed/${vk}`;
      }
    } catch {
      // ignore invalid URL
    }
  }

  const storageProvider = embedUrl
    ? "embed"
    : process.env.VIDEO_STORAGE_PROVIDER === "bunny"
    ? "bunny"
    : "local";

  const result = await prisma.$transaction(async (tx) => {
    const video = await tx.video.create({
      data: {
        slug,
        title: job.extractedTitle,
        description: job.extractedDescription || `Produção licenciada por ${job.producerName}.`,
        categoryId: categoryId!,
        tagsJson: JSON.stringify(["licenciado", job.licenseType.toLowerCase()]),
        thumbnailUrl: job.extractedThumbnail || "/api/thumbnails/velvet-midnight",
        storageProvider,
        externalVideoId: embedUrl || `imp-${job.id}`,
        durationSeconds: job.extractedDurationSec || 600,
        resolution: job.extractedResolution || "1080p",
        producerName: job.producerName,
        requiredTier: resolvedTier,
        status: "PUBLISHED",
        publishedAt: new Date(),
      },
    });

    if (parsed.data.performerStageName && parsed.data.performerLegalName) {
      await tx.performerRecord.create({
        data: {
          videoId: video.id,
          stageName: parsed.data.performerStageName,
          legalNameEncrypted: encryptSensitiveText(parsed.data.performerLegalName),
          documentType: "PASSPORT",
          birthDateVerified: true,
          consentSignedAt: new Date(),
          recordReference2257: parsed.data.recordReference2257 || job.licenseDocumentRef,
        },
      });
    }

    const updatedJob = await tx.contentImportJob.update({
      where: { id },
      data: {
        status: "IMPORTED",
        rightsVerifiedByAdminId: user!.id,
        rightsVerifiedAt: new Date(),
        createdVideoId: video.id,
      },
    });

    return { video, job: updatedJob };
  });

  await recordAuditLog({
    actorUserId: user!.id,
    action: "IMPORT_JOB_APPROVED_AND_PUBLISHED",
    targetType: "Video",
    targetId: result.video.id,
    details: { importJobId: id },
  });

  return NextResponse.json(result);
}
