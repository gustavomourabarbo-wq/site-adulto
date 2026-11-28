import { hmacSha256Hex, timingSafeEqualHex } from "@/lib/security/crypto";
import { SignedStreamResult, VideoStorageProvider } from "./types";

function getStreamSecret(): string {
  return process.env.APP_SECRET || "dev-fallback-secret-do-not-use-in-production-32chars";
}

export class LocalDevStorageProvider implements VideoStorageProvider {
  readonly name = "local" as const;

  getSignedStreamUrl(externalVideoId: string, ttlSeconds = 1800): SignedStreamResult {
    const expiresAt = Math.floor(Date.now() / 1000) + ttlSeconds;
    const payload = `${externalVideoId}:${expiresAt}`;
    const sig = hmacSha256Hex(payload, getStreamSecret());

    return {
      provider: this.name,
      playbackUrl: `/api/videos/stream/${encodeURIComponent(externalVideoId)}?expires=${expiresAt}&token=${sig}`,
      format: "mp4",
      expiresAt,
    };
  }
}

export function verifyLocalStreamToken(
  externalVideoId: string,
  expiresStr: string | null,
  token: string | null
): boolean {
  if (!expiresStr || !token) return false;
  const expiresAt = Number(expiresStr);
  if (!Number.isFinite(expiresAt) || expiresAt < Math.floor(Date.now() / 1000)) {
    return false;
  }
  const expected = hmacSha256Hex(`${externalVideoId}:${expiresAt}`, getStreamSecret());
  return timingSafeEqualHex(token, expected);
}
