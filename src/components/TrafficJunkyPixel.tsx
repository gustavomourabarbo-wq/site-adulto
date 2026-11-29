"use client";

import { useEffect, useRef, useState } from "react";
import {
  TRAFFICJUNKY_PIXEL_ID,
  buildTrafficJunkyConversionUrl,
  generateTrafficJunkyCacheBuster,
  hasFiredTrafficJunkyConversion,
  markTrafficJunkyConversionFired,
} from "@/lib/tracking/trafficjunky";

interface TrafficJunkyPixelProps {
  transactionId: string;
  amountCents: number;
  description: string;
  deduplicate?: boolean;
  timeoutMs?: number;
  onSettled?: () => void;
}

/**
 * Renders the TrafficJunky 1x1 CPA conversion tracking image inside <body>
 * once mounted on the client with a dynamic cache-buster and real order data.
 */
export function TrafficJunkyPixel({
  transactionId,
  amountCents,
  description,
  deduplicate = true,
  timeoutMs = 600,
  onSettled,
}: TrafficJunkyPixelProps) {
  const [src, setSrc] = useState<string | null>(null);
  const settledRef = useRef(false);
  const onSettledRef = useRef(onSettled);

  useEffect(() => {
    onSettledRef.current = onSettled;
  }, [onSettled]);

  const finish = () => {
    if (settledRef.current) return;
    settledRef.current = true;
    onSettledRef.current?.();
  };

  useEffect(() => {
    settledRef.current = false;

    if (!transactionId) {
      finish();
      return;
    }

    if (deduplicate && hasFiredTrafficJunkyConversion(transactionId)) {
      setSrc(null);
      finish();
      return;
    }

    markTrafficJunkyConversionFired(transactionId);
    const url = buildTrafficJunkyConversionUrl({
      transactionId,
      amountCents,
      description,
      cacheBuster: generateTrafficJunkyCacheBuster(),
    });
    setSrc(url);

    if (!onSettledRef.current) return;
    const timer = window.setTimeout(() => {
      finish();
    }, timeoutMs);

    return () => {
      window.clearTimeout(timer);
    };
  }, [transactionId, amountCents, description, deduplicate, timeoutMs]);

  if (!src) return null;

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      id={TRAFFICJUNKY_PIXEL_ID}
      src={src}
      width={1}
      height={1}
      alt=""
      style={{ border: 0 }}
      className="pointer-events-none block h-px w-px opacity-0"
      onLoad={finish}
      onError={finish}
    />
  );
}
