import { BunnyStreamProvider } from "./bunny";
import { LocalDevStorageProvider } from "./local";
import { VideoStorageProvider } from "./types";

export function getVideoStorageProvider(override?: string): VideoStorageProvider {
  const provider = override || process.env.VIDEO_STORAGE_PROVIDER || "local";
  if (provider === "bunny") {
    return new BunnyStreamProvider();
  }
  return new LocalDevStorageProvider();
}

export * from "./types";
