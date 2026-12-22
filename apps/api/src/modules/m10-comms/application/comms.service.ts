import { Inject, Injectable } from "@nestjs/common";
import { ERROR_CODES, generateUuidV7 } from "@ap-care/shared";
import { z } from "zod";
import { DomainError, notFoundAntiEnumError } from "../../../shared/errors/domain-error.js";
import { PolicyEngine, type SessionActor } from "../../../shared/security/policy.engine.js";
import { findForbiddenPhiTerm } from "../domain/comms.policy.js";
import { CommsRepository } from "../infrastructure/comms.repository.js";
import { MockNotificationAdapter } from "../infrastructure/mock-notification.adapter.js";

const prefsSchema = z.object({
  emailEnabled: z.boolean(),
  smsEnabled: z.boolean(),
  inAppEnabled: z.boolean()
});

const dispatchSchema = z.object({
  recipientUserId: z.string().uuid(),
  channel: z.enum(["in_app", "email", "sms"]),
  category: z.enum(["security", "legal", "appointment", "payment", "result_ready", "support", "system"]),
  subject: z.string().trim().min(1).max(160),
  body: z.string().trim().min(1).max(500),
  simulateFailure: z.boolean().optional()
});

@Injectable()
export class CommsService {
  constructor(
    @Inject(CommsRepository) private readonly repo: CommsRepository,
    @Inject(MockNotificationAdapter) private readonly adapter: MockNotificationAdapter,
    @Inject(PolicyEngine) private readonly policy: PolicyEngine
  ) {}

  async listOwn(actor: SessionActor) {
    this.policy.assertCan(actor, "comms:read_own");
    const items = await this.repo.listOwnNotifications(actor);
    return { items };
  }

  async markRead(actor: SessionActor, id: string) {
    this.policy.assertCan(actor, "comms:read_own");
    const updated = await this.repo.markRead(actor, id);
    if (!updated) throw notFoundAntiEnumError();
    return updated;
  }

  async updatePreferences(actor: SessionActor, input: unknown) {
    this.policy.assertCan(actor, "comms:manage_prefs");
    const parsed = prefsSchema.safeParse(input);
    if (!parsed.success) {
      throw new DomainError({
        code: ERROR_CODES.ERR_VALIDATION_FAILED,
        status: 400,
        title: "Invalid Preferences",
        message: "Preferences must specify boolean channel flags."
      });
    }
    const saved = await this.repo.upsertPreferences(actor, parsed.data);
    return {
      ...saved,
      mandatoryCategoriesLockedOn: ["security", "legal"]
    };
  }

  async dispatch(actor: SessionActor, input: unknown) {
    this.policy.assertCan(actor, "comms:dispatch");
    const parsed = dispatchSchema.safeParse(input);
    if (!parsed.success) {
      throw new DomainError({
        code: ERROR_CODES.ERR_VALIDATION_FAILED,
        status: 400,
        title: "Invalid Notification Payload",
        message: "Please provide valid recipient, channel, category, subject, and body."
      });
    }

    const forbidden = findForbiddenPhiTerm(parsed.data.subject, parsed.data.body);
    if (forbidden) {
      throw new DomainError({
        code: ERROR_CODES.ERR_PHI_IN_COMMS_FORBIDDEN,
        status: 422,
        title: "Sensitive Content Forbidden in Notification",
        message: `Notifications must never contain clinical outcomes, analyte names, or authentication secrets (blocked term detected).`
      });
    }

    const attempt = await this.adapter.send({
      channel: parsed.data.channel,
      recipientUserId: parsed.data.recipientUserId,
      subject: parsed.data.subject,
      body: parsed.data.body,
      simulateFailure: parsed.data.simulateFailure
    });

    const id = generateUuidV7();
    const correlationId = generateUuidV7();
    return this.repo.createNotification(actor, {
      id,
      recipientUserId: parsed.data.recipientUserId,
      channel: parsed.data.channel,
      category: parsed.data.category,
      subject: parsed.data.subject,
      body: parsed.data.body,
      status: attempt.delivered ? "delivered" : "dlq",
      attemptCount: 1,
      lastErrorCode: attempt.errorCode ?? null,
      correlationId
    });
  }

  async listDlq(actor: SessionActor) {
    this.policy.assertCan(actor, "comms:dlq_manage");
    const items = await this.repo.listDlq(actor);
    return { items };
  }

  async retryDlq(actor: SessionActor, id: string) {
    this.policy.assertCan(actor, "comms:dlq_manage");
    const existing = await this.repo.findById(actor, id);
    if (!existing) throw notFoundAntiEnumError();
    if (existing.attemptCount >= existing.maxAttempts) {
      throw new DomainError({
        code: ERROR_CODES.ERR_INVALID_STATE_TRANSITION,
        status: 422,
        title: "Retry Budget Exhausted",
        message: "This notification has reached its maximum delivery retry attempts."
      });
    }
    const attempt = await this.adapter.send({
      channel: existing.channel,
      recipientUserId: existing.recipientUserId,
      subject: existing.subject,
      body: existing.body
    });
    const updated = await this.repo.recordRetryResult(actor, {
      id,
      nextStatus: attempt.delivered ? "delivered" : "dlq",
      nextAttemptCount: existing.attemptCount + 1,
      lastErrorCode: attempt.errorCode ?? null
    });
    if (!updated) throw notFoundAntiEnumError();
    return updated;
  }
}
