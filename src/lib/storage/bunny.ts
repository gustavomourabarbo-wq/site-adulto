import crypto from "node:crypto";
import { SignedStreamResult, VideoStorageProvider } from "./types";

/**
 * Bunny.net Stream Provider (HLS + Token Authentication)
 * Bunny.net permite conteúdo adulto legal e gera URLs temporárias assinadas.
 */
export class BunnyStreamProvider implements VideoStorageProvider {
  readonly name = "bunny" as const;

  getSignedStreamUrl(externalVideoId: string, ttlSeconds = 3600): SignedStreamResult {
    const cdnHost = process.env.BUNNY_STREAM_CDN_HOSTNAME;
    const tokenKey = process.env.BUNNY_STREAM_TOKEN_KEY;
    if (!cdnHost || !tokenKey) {
      throw new Error(
        "Bunny Stream não configurado. Defina BUNNY_STREAM_CDN_HOSTNAME e BUNNY_STREAM_TOKEN_KEY."
      );
    }

    const expiresAt = Math.floor(Date.now() / 1000) + ttlSeconds;
    const path = `/${externalVideoId}/playlist.m3u8`;
    const hashable = `${tokenKey}${path}${expiresAt}`;
    const token = crypto
      .createHash("sha256")
      .update(hashable)
      .digest("base64")
      .replace(/\+/g, "-")
      .replace(/\//g, "_")
      .replace(/=+$/, "");

    return {
      provider: this.name,
      playbackUrl: `https://${cdnHost}${path}?token=${token}&expires=${expiresAt}`,
      format: "hls",
      expiresAt,
    };
  }
}
