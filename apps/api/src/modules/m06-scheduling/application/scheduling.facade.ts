import { Inject, Injectable } from "@nestjs/common";
import type { SessionActor } from "../../../shared/security/policy.engine.js";
import { SchedulingRepository } from "../infrastructure/scheduling.repository.js";

/**
 * Public facade for M06 Scheduling (ARC-005).
 */
@Injectable()
export class SchedulingFacade {
  constructor(@Inject(SchedulingRepository) private readonly repo: SchedulingRepository) {}

  async getAppointmentForOrder(actor: SessionActor, appointmentId: string) {
    return this.repo.findAppointmentForOrder(actor, appointmentId);
  }
}
