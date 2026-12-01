export const TRAFFICJUNKY_PIXEL_ID = "1000604161_cpa_testing";
export const TRAFFICJUNKY_ACCOUNT_ID = "1000604161";
export const TRAFFICJUNKY_MEMBER_ID = "1009513011";
export const TRAFFICJUNKY_PIXEL_ENDPOINT = "https://ads.trafficjunky.net/ct";

export const TRAFFICJUNKY_DELEGATE_CH_CONTENT =
  "sec-ch-ua https://ads.trafficjunky.net; sec-ch-ua-arch https://ads.trafficjunky.net; sec-ch-ua-full-version-list https://ads.trafficjunky.net; sec-ch-ua-mobile https://ads.trafficjunky.net; sec-ch-ua-model https://ads.trafficjunky.net; sec-ch-ua-platform https://ads.trafficjunky.net; sec-ch-ua-platform-version https://ads.trafficjunky.net;";

const FIRED_STORAGE_PREFIX = "tj_cpa_fired_";

export interface TrafficJunkyConversionInput {
  transactionId: string;
  amountCents: number;
  description: string;
  cacheBuster?: string;
}

/** Generate a numeric cache-buster token for TrafficJunky conversion requests. */
export function generateTrafficJunkyCacheBuster(): string {
  if (typeof globalThis.crypto !== "undefined" && typeof globalThis.crypto.getRandomValues === "function") {
    const buf = new Uint32Array(1);
    globalThis.crypto.getRandomValues(buf);
    return String(100_000_000 + (buf[0] % 900_000_000));
  }
  return String(Math.floor(100_000_000 + Math.random() * 900_000_000));
}

/** Format integer cents as a dot-separated decimal string (e.g. 2990 -> "29.90"). */
export function formatTrafficJunkyValue(amountCents: number): string {
  const safeCents = Number.isFinite(amountCents) ? Math.max(0, amountCents) : 0;
  return (safeCents / 100).toFixed(2);
}

/** Build the TrafficJunky CPA conversion tracking URL with real transaction parameters. */
export function buildTrafficJunkyConversionUrl(input: TrafficJunkyConversionInput): string {
  const url = new URL(TRAFFICJUNKY_PIXEL_ENDPOINT);
  url.searchParams.set("a", TRAFFICJUNKY_ACCOUNT_ID);
  url.searchParams.set("member_id", TRAFFICJUNKY_MEMBER_ID);
  url.searchParams.set("cb", input.cacheBuster || generateTrafficJunkyCacheBuster());
  url.searchParams.set("cti", input.transactionId);
  url.searchParams.set("ctv", formatTrafficJunkyValue(input.amountCents));
  url.searchParams.set("ctd", input.description);
  return url.toString();
}

/** Check whether a conversion pixel for this transactionId was already fired in this browser. */
export function hasFiredTrafficJunkyConversion(transactionId: string): boolean {
  if (typeof window === "undefined" || !transactionId) return false;
  try {
    return window.localStorage.getItem(`${FIRED_STORAGE_PREFIX}${transactionId}`) === "1";
  } catch {
    return false;
  }
}

/** Record that a conversion pixel for this transactionId has fired in this browser. */
export function markTrafficJunkyConversionFired(transactionId: string): void {
  if (typeof window === "undefined" || !transactionId) return;
  try {
    window.localStorage.setItem(`${FIRED_STORAGE_PREFIX}${transactionId}`, "1");
  } catch {
    // Ignore storage errors in restricted browsing contexts.
  }
}
