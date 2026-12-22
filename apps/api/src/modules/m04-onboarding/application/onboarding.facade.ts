import { Inject, Injectable } from "@nestjs/common";
import type { SessionActor } from "../../../shared/security/policy.engine.js";
import { OnboardingService } from "./onboarding.service.js";

/**
 * Public facade for M04 Student Onboarding (ARC-005).
 */
@Injectable()
export class OnboardingFacade {
  constructor(@Inject(OnboardingService) private readonly service: OnboardingService) {}

  async assertStudentBookingReady(actor: SessionActor, programmeVersionId: string): Promise<string> {
    return this.service.assertStudentBookingReady(actor, programmeVersionId);
  }

  async resolveAuthorisationForOrder(actor: SessionActor, studentId: string, programmeVersionId: string) {
    return this.service.resolveAuthorisationForOrder(actor, studentId, programmeVersionId);
  }
}
