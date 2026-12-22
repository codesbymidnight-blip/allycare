import { Inject, Injectable } from "@nestjs/common";
import type { SessionActor } from "../../../shared/security/policy.engine.js";
import type { OrderStatus } from "../domain/screening.policy.js";
import { ScreeningService } from "./screening.service.js";

/**
 * Public facade for M07 Screening Coordination (ARC-005).
 */
@Injectable()
export class ScreeningFacade {
  constructor(@Inject(ScreeningService) private readonly service: ScreeningService) {}

  async getOrderBundleForResults(actor: SessionActor, orderId: string) {
    return this.service.getOrderBundleForResults(actor, orderId);
  }

  async updateOrderStatusForResults(
    actor: SessionActor,
    orderId: string,
    nextStatus: OrderStatus,
    confirmatoryLabId?: string | null
  ) {
    return this.service.updateOrderStatusForResults(actor, orderId, nextStatus, confirmatoryLabId);
  }
}
