export interface SignedStreamResult {
  provider: "bunny" | "local";
  playbackUrl: string;
  format: "hls" | "mp4";
  expiresAt: number; // Unix timestamp in seconds
}

export interface VideoStorageProvider {
  readonly name: "bunny" | "local";
  getSignedStreamUrl(externalVideoId: string, ttlSeconds?: number): SignedStreamResult;
}
