import { Injectable } from "@nestjs/common";
import { loadEnv } from "../../../shared/config/env.js";
import {
  verifyHmacSha512Signature,
  type SandboxPspProvider
} from "../domain/finance.policy.js";
import type {
  HostedCheckoutSession,
  PaymentGatewayPort,
  VerifiedWebhookPayload
} from "./payment-gateway.port.js";

/**
 * Vendor-neutral Sandbox PSP Adapter (`PAYMENT_ARCHITECTURE.md` / ADR-009).
 * ZERO live payment network calls; explicitly refuses to activate when APP_ENV === "production".
 */
@Injectable()
export class SandboxPspAdapter implements PaymentGatewayPort {
  private readonly env = loadEnv();

  getWebhookSecret(): string {
    if (this.env.APP_ENV === "production") {
      throw new Error("SANDBOX_PSP_FORBIDDEN: SandboxPspAdapter cannot run in production.");
    }
    return process.env.SANDBOX_PSP_WEBHOOK_SECRET ?? "synthetic_sandbox_psp_webhook_secret_0123456789";
  }

  async createHostedCheckout(input: {
    readonly providerCode: SandboxPspProvider;
    readonly providerReference: string;
    readonly amountKobo: bigint;
    readonly currencyCode: string;
  }): Promise<HostedCheckoutSession> {
    if (this.env.APP_ENV === "production") {
      throw new Error("SANDBOX_PSP_FORBIDDEN: SandboxPspAdapter cannot create live checkout sessions.");
    }
    return {
      providerCode: input.providerCode,
      providerReference: input.providerReference,
      hostedCheckoutUrl: `https://sandbox-checkout.apcare.invalid/${input.providerCode}/pay/${encodeURIComponent(input.providerReference)}`
    };
  }

  verifyWebhookSignature(rawBody: Buffer, signatureHeader: string | undefined): boolean {
    return verifyHmacSha512Signature(rawBody, signatureHeader, this.getWebhookSecret());
  }

  parseVerifiedWebhook(rawBody: Buffer): VerifiedWebhookPayload | null {
    try {
      const json = JSON.parse(rawBody.toString("utf8")) as Record<string, unknown>;
      const providerEventId = typeof json.eventId === "string" ? json.eventId.trim() : "";
      const providerReference = typeof json.reference === "string" ? json.reference.trim() : "";
      const currencyCode = typeof json.currency === "string" ? json.currency.trim().toUpperCase() : "";
      const status = json.status === "success" || json.status === "failed" ? json.status : null;
      if (!providerEventId || !providerReference || !currencyCode || !status) return null;

      const capturedRaw = json.amountKobo;
      const feeRaw = json.gatewayFeeKobo ?? 0;
      const vatRaw = json.gatewayVatKobo ?? 0;
      const capturedAmountKobo = BigInt(String(capturedRaw));
      const gatewayFeeKobo = BigInt(String(feeRaw));
      const gatewayVatKobo = BigInt(String(vatRaw));
      if (capturedAmountKobo < 0n || gatewayFeeKobo < 0n || gatewayVatKobo < 0n) return null;

      return {
        providerEventId,
        providerReference,
        capturedAmountKobo,
        gatewayFeeKobo,
        gatewayVatKobo,
        currencyCode,
        status
      };
    } catch {
      return null;
    }
  }
}
