import { CCBillGateway } from "./ccbill";
import { S6xpayGateway } from "./s6xpay";
import { SandboxGateway } from "./sandbox";
import { SegpayGateway } from "./segpay";
import { GatewayProviderName, PaymentGateway } from "./types";
import { VerotelGateway } from "./verotel";

export function getPaymentGateway(provider?: GatewayProviderName): PaymentGateway {
  const envProvider = process.env.PAYMENT_GATEWAY_PROVIDER;
  const selected = (provider ||
    (envProvider && envProvider !== "sandbox" ? envProvider : "s6xpay") ||
    "s6xpay") as GatewayProviderName;

  switch (selected) {
    case "s6xpay":
      return new S6xpayGateway();
    case "ccbill":
      return new CCBillGateway();
    case "segpay":
      return new SegpayGateway();
    case "verotel":
      return new VerotelGateway();
    case "sandbox":
      return new SandboxGateway();
    default:
      return new S6xpayGateway();
  }
}

export * from "./types";
export * from "./s6xpay";
