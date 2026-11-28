import { NextRequest, NextResponse } from "next/server";
import { hmacSha256Hex } from "@/lib/security/crypto";
import { POST as webhookPost } from "@/app/api/webhooks/payments/[provider]/route";

export async function POST(req: NextRequest) {
  if (process.env.NODE_ENV === "production" || process.env.PAYMENT_GATEWAY_PROVIDER !== "sandbox") {
    return NextResponse.json({ error: "Disponível apenas em modo sandbox local." }, { status: 403 });
  }

  const { subscriptionId, amountCents, currency } = await req.json().catch(() => ({}));
  if (!subscriptionId) {
    return NextResponse.json({ error: "subscriptionId obrigatório." }, { status: 400 });
  }

  const payload = JSON.stringify({
    eventId: `sbx_evt_${Date.now()}`,
    eventType: "SUBSCRIPTION_ACTIVATED",
    subscriptionId,
    gatewaySubscriptionId: `sbx_sub_${subscriptionId}`,
    gatewayTransactionId: `sbx_tx_${Date.now()}`,
    amountCents: Number(amountCents || 1990),
    currency: currency || "USD",
  });

  const secret = process.env.PAYMENT_WEBHOOK_SECRET || "dev-webhook-secret-change-in-production";
  const signature = hmacSha256Hex(payload, secret);

  const syntheticReq = new NextRequest(
    new URL("/api/webhooks/payments/sandbox", req.url),
    {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-noirve-signature": signature,
      },
      body: payload,
    }
  );

  return webhookPost(syntheticReq, { params: Promise.resolve({ provider: "sandbox" }) });
}
