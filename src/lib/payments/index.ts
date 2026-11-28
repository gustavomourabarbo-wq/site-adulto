import { CCBillGateway } from "./ccbill";
import { SandboxGateway } from "./sandbox";
import { SegpayGateway } from "./segpay";
import { GatewayProviderName, PaymentGateway } from "./types";
import { VerotelGateway } from "./verotel";

export function getPaymentGateway(provider?: GatewayProviderName): PaymentGateway {
  const selected = (provider ||
    process.env.PAYMENT_GATEWAY_PROVIDER ||
    "sandbox") as GatewayProviderName;

  switch (selected) {
    case "ccbill":
      return new CCBillGateway();
    case "segpay":
      return new SegpayGateway();
    case "verotel":
      return new VerotelGateway();
    case "sandbox":
    default:
      return new SandboxGateway();
  }
}

export * from "./types";
