import { describe, expect, it } from "vitest";
import {
  TRAFFICJUNKY_ACCOUNT_ID,
  TRAFFICJUNKY_DELEGATE_CH_CONTENT,
  TRAFFICJUNKY_MEMBER_ID,
  TRAFFICJUNKY_PIXEL_ID,
  buildTrafficJunkyConversionUrl,
  formatTrafficJunkyValue,
  generateTrafficJunkyCacheBuster,
} from "../src/lib/tracking/trafficjunky";

describe("TrafficJunky CPA Conversion Tracking", () => {
  it("formats cents into fixed two-decimal strings", () => {
    expect(formatTrafficJunkyValue(2990)).toBe("29.90");
    expect(formatTrafficJunkyValue(4990)).toBe("49.90");
    expect(formatTrafficJunkyValue(29090)).toBe("290.90");
    expect(formatTrafficJunkyValue(-100)).toBe("0.00");
  });

  it("generates numeric cache-buster strings", () => {
    const cb = generateTrafficJunkyCacheBuster();
    expect(cb).toMatch(/^\d+$/);
  });

  it("builds conversion pixel URL with real transaction parameters", () => {
    const urlStr = buildTrafficJunkyConversionUrl({
      transactionId: "pay_cm123abc",
      amountCents: 4990,
      description: "NOIRVE PREMIUM - Mensal",
      cacheBuster: "987654321",
    });

    const url = new URL(urlStr);
    expect(url.origin + url.pathname).toBe("https://ads.trafficjunky.net/ct");
    expect(url.searchParams.get("a")).toBe(TRAFFICJUNKY_ACCOUNT_ID);
    expect(url.searchParams.get("member_id")).toBe(TRAFFICJUNKY_MEMBER_ID);
    expect(url.searchParams.get("cb")).toBe("987654321");
    expect(url.searchParams.get("cti")).toBe("pay_cm123abc");
    expect(url.searchParams.get("ctv")).toBe("49.90");
    expect(url.searchParams.get("ctd")).toBe("NOIRVE PREMIUM - Mensal");
  });

  it("exports the exact pixel id and Delegate-CH header directives", () => {
    expect(TRAFFICJUNKY_PIXEL_ID).toBe("1000604161_cpa_testing");
    expect(TRAFFICJUNKY_ACCOUNT_ID).toBe("1000604161");
    expect(TRAFFICJUNKY_MEMBER_ID).toBe("1009513011");
    expect(TRAFFICJUNKY_DELEGATE_CH_CONTENT).toContain("sec-ch-ua https://ads.trafficjunky.net;");
    expect(TRAFFICJUNKY_DELEGATE_CH_CONTENT).toContain(
      "sec-ch-ua-platform-version https://ads.trafficjunky.net;"
    );
  });
});
