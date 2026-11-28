import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { canAccessTier, getCurrentUser } from "@/lib/auth/session";
import { getVideoStorageProvider } from "@/lib/storage";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const video = await prisma.video.findUnique({
    where: { slug },
    include: { category: true },
  });

  if (!video || video.status !== "PUBLISHED") {
    return NextResponse.json({ error: "Vídeo não encontrado." }, { status: 404 });
  }

  const user = await getCurrentUser();
  const userTier = user ? user.effectiveTier : "VISITOR";

  // Visitantes podem assistir prévias FREE; demais exigem autenticação e plano compatível
  const allowed = canAccessTier(userTier, video.requiredTier);
  if (!allowed) {
    return NextResponse.json(
      {
        error: "Assinatura necessária para acessar este conteúdo.",
        requiredTier: video.requiredTier,
        currentTier: userTier,
      },
      { status: 403 }
    );
  }

  const signed =
    video.storageProvider === "embed"
      ? {
          provider: "embed" as const,
          playbackUrl: video.externalVideoId,
          format: "embed" as const,
          expiresAt: Math.floor(Date.now() / 1000) + 3600,
        }
      : getVideoStorageProvider(video.storageProvider).getSignedStreamUrl(
          video.externalVideoId,
          3600
        );

  await prisma.video.update({
    where: { id: video.id },
    data: { viewsCount: { increment: 1 } },
  });

  if (user) {
    await prisma.watchHistory.upsert({
      where: { userId_videoId: { userId: user.id, videoId: video.id } },
      update: { watchedAt: new Date() },
      create: { userId: user.id, videoId: video.id, progressSeconds: 0 },
    });
  }

  return NextResponse.json({
    stream: signed,
    videoId: video.id,
    title: video.title,
  });
}
