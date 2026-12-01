import { describe, expect, it } from "vitest";
import {
  extractPornhubId,
  isThumbnailUrlExpired,
  resolveVideoThumbnailUrl,
} from "../src/lib/thumbnails";

describe("Thumbnail URL expiration & resolution", () => {
  it("detects expired validto query parameters", () => {
    const expiredUrl =
      "https://pix-cdn77.phncdn.com/c6371/videos/202510/15/26393725/original_26393725.mp4/plain/rs:fit:320:240?hash=abc&validto=1700000000";
    expect(isThumbnailUrlExpired(expiredUrl)).toBe(true);
  });

  it("detects expired hdnea exp parameters", () => {
    const expiredHdnea =
      "https://pix-fl.phncdn.com/c6371/videos/202508/22/20097715/original.jpg?hdnea=st=1700000000~exp=1700086400~hdl=-1~hmac=123";
    expect(isThumbnailUrlExpired(expiredHdnea)).toBe(true);
  });

  it("treats static ei.phncdn.com URLs and future tokens as valid", () => {
    const staticUrl =
      "https://ei.phncdn.com/videos/202506/18/470498675/original/(m=eaf8Ggaaaa)(mh=olCmvtC7YcdlMt4v)12.jpg";
    expect(isThumbnailUrlExpired(staticUrl)).toBe(false);

    const futureSec = Math.floor(Date.now() / 1000) + 86400;
    const futureUrl = `https://pix-cdn77.phncdn.com/test.jpg?hash=xyz&validto=${futureSec}`;
    expect(isThumbnailUrlExpired(futureUrl)).toBe(false);
  });

  it("extracts Pornhub viewkey from embed URL and resolves live endpoint when expired", () => {
    expect(extractPornhubId("https://www.pornhub.com/embed/68a8561a82537")).toBe(
      "68a8561a82537"
    );

    const resolved = resolveVideoThumbnailUrl({
      thumbnailUrl: "https://pix-cdn77.phncdn.com/foo.jpg?hash=abc&validto=1700000000",
      externalVideoId: "https://www.pornhub.com/embed/68a8561a82537",
      slug: "video-teste",
    });

    expect(resolved).toBe("/api/thumbnails/live?id=68a8561a82537&slug=video-teste");
  });
});
