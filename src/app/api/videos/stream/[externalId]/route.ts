import { NextRequest, NextResponse } from "next/server";
import { verifyLocalStreamToken } from "@/lib/storage/local";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ externalId: string }> }
) {
  const { externalId } = await context.params;
  const { searchParams } = new URL(req.url);
  const expires = searchParams.get("expires");
  const token = searchParams.get("token");

  if (!verifyLocalStreamToken(externalId, expires, token)) {
    return NextResponse.json(
      { error: "URL temporária inválida ou expirada." },
      { status: 403 }
    );
  }

  // Em desenvolvimento local, retorna metadados de stream verificado (em produção usa Bunny HLS)
  return NextResponse.json({
    ok: true,
    externalId,
    message:
      "Stream local autorizado via HMAC temporário. Em produção, configure VIDEO_STORAGE_PROVIDER=bunny para HLS (.m3u8).",
    expiresAt: Number(expires),
  });
}
