import type { SandboxPspProvider } from "../domain/finance.policy.js";

export const PAYMENT_GATEWAY_PORT = Symbol("PAYMENT_GATEWAY_PORT");

export interface HostedCheckoutSession {
  readonly providerCode: SandboxPspProvider;
  readonly providerReference: string;
  readonly hostedCheckoutUrl: string;
}

export interface VerifiedWebhookPayload {
  readonly providerEventId: string;
  readonly providerReference: string;
  readonly capturedAmountKobo: bigint;
  readonly gatewayFeeKobo: bigint;
  readonly gatewayVatKobo: bigint;
  readonly currencyCode: string;
  readonly status: "success" | "failed";
}

export interface PaymentGatewayPort {
  createHostedCheckout(input: {
    readonly providerCode: SandboxPspProvider;
    readonly providerReference: string;
    readonly amountKobo: bigint;
    readonly currencyCode: string;
  }): Promise<HostedCheckoutSession>;

  verifyWebhookSignature(rawBody: Buffer, signatureHeader: string | undefined): boolean;

  parseVerifiedWebhook(rawBody: Buffer): VerifiedWebhookPayload | null;
}
