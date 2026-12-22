import { Inject, Injectable } from "@nestjs/common";
import type { SessionActor } from "../../../shared/security/policy.engine.js";
import { ProgrammeService } from "./programme.service.js";

/**
 * Public facade for M03 Programme Management (ARC-005).
 */
@Injectable()
export class ProgrammeFacade {
  constructor(@Inject(ProgrammeService) private readonly service: ProgrammeService) {}

  async getPublishedVersionForBooking(actor: SessionActor, versionId: string) {
    return this.service.getPublishedVersionForBooking(actor, versionId);
  }

  async getVersionClinicalConfig(actor: SessionActor, versionId: string) {
    return this.service.getVersionClinicalConfig(actor, versionId);
  }
}
