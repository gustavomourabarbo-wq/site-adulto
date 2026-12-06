import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { canAccessTier, getCurrentUser } from "@/lib/auth/session";
import { getVideoStorageProvider } from "@/lib/storage";
import { getResilientVideoBySlug } from "@/lib/cached-data";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const video = await getResilientVideoBySlug(slug);

    if (!video || video.status !== "PUBLISHED") {
      return NextResponse.json({ error: "Vídeo não encontrado." }, { status: 404 });
    }

    const user = await getCurrentUser();
    const userTier = user ? user.effectiveTier : "VISITOR";

    // Visitantes podem assistir prévias FREE; demais exigem autenticação e plano compatível
    const allowed =
      video.requiredTier.toUpperCase() === "FREE" ||
      canAccessTier(userTier, video.requiredTier);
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

    try {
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
    } catch {
      // Ignora erro de D1 em contagem de views para garantir entrega do vídeo
    }

    return NextResponse.json({
      stream: signed,
      videoId: video.id,
      title: video.title,
      currentTier: userTier,
    });
  } catch (error) {
    console.error("Erro no streaming do vídeo:", error);
    return NextResponse.json({ error: "Erro interno ao reproduzir vídeo." }, { status: 500 });
  }
}
