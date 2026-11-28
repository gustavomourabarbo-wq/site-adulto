import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/admin-guard";
import { recordAuditLog } from "@/lib/security/audit";

const CreateVideoSchema = z.object({
  title: z.string().min(3).max(160),
  description: z.string().min(10).max(2000),
  categoryId: z.string().min(1),
  tags: z.array(z.string()).default([]),
  thumbnailUrl: z.string().min(1),
  externalVideoId: z.string().min(1),
  storageProvider: z.enum(["local", "bunny"]).default("local"),
  durationSeconds: z.number().int().min(1),
  resolution: z.enum(["720p", "1080p", "4K"]).default("1080p"),
  producerName: z.string().min(2),
  requiredTier: z.enum(["FREE", "BASIC", "PREMIUM", "VIP"]).default("BASIC"),
  isFeatured: z.boolean().default(false),
  isExclusive: z.boolean().default(false),
});

const PatchVideoSchema = z.object({
  id: z.string().min(1),
  status: z.enum(["DRAFT", "PENDING_REVIEW", "PUBLISHED", "ARCHIVED", "REMOVED"]).optional(),
  requiredTier: z.enum(["FREE", "BASIC", "PREMIUM", "VIP"]).optional(),
  isFeatured: z.boolean().optional(),
});

export async function GET() {
  const { error } = await requireAdmin();
  if (error) return error;

  const videos = await prisma.video.findMany({
    include: { category: true },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json({ videos });
}

export async function POST(req: NextRequest) {
  const { user, error } = await requireAdmin();
  if (error) return error;

  const body = await req.json().catch(() => ({}));
  const parsed = CreateVideoSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || "Dados inválidos." }, { status: 400 });
  }

  const slugBase = parsed.data.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
  const slug = `${slugBase}-${Date.now().toString(36)}`;

  const video = await prisma.video.create({
    data: {
      slug,
      title: parsed.data.title,
      description: parsed.data.description,
      categoryId: parsed.data.categoryId,
      tagsJson: JSON.stringify(parsed.data.tags),
      thumbnailUrl: parsed.data.thumbnailUrl,
      storageProvider: parsed.data.storageProvider,
      externalVideoId: parsed.data.externalVideoId,
      durationSeconds: parsed.data.durationSeconds,
      resolution: parsed.data.resolution,
      producerName: parsed.data.producerName,
      requiredTier: parsed.data.requiredTier,
      isFeatured: parsed.data.isFeatured,
      isExclusive: parsed.data.isExclusive,
      status: "PUBLISHED",
      publishedAt: new Date(),
    },
  });

  await recordAuditLog({
    actorUserId: user!.id,
    action: "VIDEO_CREATED",
    targetType: "Video",
    targetId: video.id,
  });

  return NextResponse.json({ video }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const { user, error } = await requireAdmin();
  if (error) return error;

  const body = await req.json().catch(() => ({}));
  const parsed = PatchVideoSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Atualização inválida." }, { status: 400 });
  }

  const video = await prisma.video.update({
    where: { id: parsed.data.id },
    data: {
      status: parsed.data.status,
      requiredTier: parsed.data.requiredTier,
      isFeatured: parsed.data.isFeatured,
      publishedAt: parsed.data.status === "PUBLISHED" ? new Date() : undefined,
    },
  });

  await recordAuditLog({
    actorUserId: user!.id,
    action: "VIDEO_UPDATED",
    targetType: "Video",
    targetId: video.id,
    details: parsed.data,
  });

  return NextResponse.json({ video });
}
