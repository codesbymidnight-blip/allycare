import { Inject, Injectable } from "@nestjs/common";
import type { SessionActor } from "../../../shared/security/policy.engine.js";
import { ProviderService } from "./provider.service.js";

/**
 * Public facade for M05 Provider Network (sole cross-module entry point — ARC-005).
 */
@Injectable()
export class ProviderFacade {
  constructor(@Inject(ProviderService) private readonly service: ProviderService) {}

  async assertLabReadyForRole(
    actor: SessionActor,
    partnerLabId: string,
    serviceRole: "primary" | "confirmatory"
  ): Promise<void> {
    return this.service.assertLabReadyForRole(actor, partnerLabId, serviceRole);
  }
}
