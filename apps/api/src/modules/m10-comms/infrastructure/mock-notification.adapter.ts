import { Injectable } from "@nestjs/common";
import { loadEnv } from "../../../shared/config/env.js";

export interface DeliveryAttemptResult {
  readonly delivered: boolean;
  readonly errorCode?: string;
}

/**
 * Vendor-neutral sandbox notification sink (DEC-023 unapproved).
 * Refuses live delivery when INT_SMS_LIVE / INT_EMAIL_LIVE are enabled without approval.
 */
@Injectable()
export class MockNotificationAdapter {
  private readonly env = loadEnv();

  async send(input: {
    readonly channel: "in_app" | "email" | "sms";
    readonly recipientUserId: string;
    readonly subject: string;
    readonly body: string;
    readonly simulateFailure?: boolean | undefined;
  }): Promise<DeliveryAttemptResult> {
    if (
      (input.channel === "sms" && this.env.INT_SMS_LIVE) ||
      (input.channel === "email" && this.env.INT_EMAIL_LIVE)
    ) {
      return { delivered: false, errorCode: "ERR_VENDOR_NOT_APPROVED" };
    }
    if (input.simulateFailure && this.env.APP_ENV !== "production") {
      return { delivered: false, errorCode: "ERR_MOCK_GATEWAY_FAILURE" };
    }
    return { delivered: true };
  }
}
