import { describe, expect, it } from "vitest";
import {
  detectPlatformAndEmbed,
  getCategorySearchKeywords,
  parseDurationToSeconds,
  suggestMajorityPaidTier,
} from "../src/lib/importer/content-importer";

describe("Content Importer & Video Extractors", () => {
  it("parses diverse duration formats into integer seconds", () => {
    expect(parseDurationToSeconds("10:15")).toBe(615);
    expect(parseDurationToSeconds("1:00:00")).toBe(3600);
    expect(parseDurationToSeconds("15 min")).toBe(900);
    expect(parseDurationToSeconds("45 sec")).toBe(45);
    expect(parseDurationToSeconds(720)).toBe(720);
    expect(parseDurationToSeconds(null)).toBe(600);
    expect(parseDurationToSeconds("")).toBe(600);
  });

  it("detects Pornhub viewkey and generates official embed URL", () => {
    const url = new URL("https://www.pornhub.com/view_video.php?viewkey=ph654321");
    const res = detectPlatformAndEmbed(url);
    expect(res.platform).toBe("pornhub");
    expect(res.officialEmbedUrl).toBe("https://www.pornhub.com/embed/ph654321");
  });

  it("detects XVideos video id and generates official embed URL", () => {
    const url = new URL("https://www.xvideos.com/video.abc12345/scene_title_example");
    const res = detectPlatformAndEmbed(url);
    expect(res.platform).toBe("xvideos");
    expect(res.officialEmbedUrl).toBe("https://www.xvideos.com/embedframe/abc12345");
  });

  it("maps internal category slugs to optimized search terms", () => {
    expect(getCategorySearchKeywords("originals", "Noirvé Originals")).toBe("hd exclusive");
    expect(getCategorySearchKeywords("couples", "Casais")).toBe("couples romantic");
    expect(getCategorySearchKeywords("after-hours", "After Hours")).toBe("party night");
    expect(getCategorySearchKeywords("custom-cat", "Loiras")).toBe("loiras");
  });

  it("maintains 80% paid and 20% free tier distribution", () => {
    const tiers = Array.from({ length: 10 }, (_, i) => suggestMajorityPaidTier(i));
    const freeCount = tiers.filter((t) => t === "FREE").length;
    const paidCount = tiers.filter((t) => t !== "FREE").length;
    expect(freeCount).toBe(2);
    expect(paidCount).toBe(8);
  });
});
