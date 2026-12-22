import { Module } from "@nestjs/common";
import { FinanceController } from "./api/finance.controller.js";
import { PaymentWebhookController } from "./api/payment-webhook.controller.js";
import { FinanceService } from "./application/finance.service.js";
import { FinanceRepository } from "./infrastructure/finance.repository.js";
import { PAYMENT_GATEWAY_PORT } from "./infrastructure/payment-gateway.port.js";
import { SandboxPspAdapter } from "./infrastructure/sandbox-psp.adapter.js";

@Module({
  controllers: [FinanceController, PaymentWebhookController],
  providers: [
    FinanceRepository,
    FinanceService,
    {
      provide: PAYMENT_GATEWAY_PORT,
      useClass: SandboxPspAdapter
    }
  ]
})
export class FinanceModule {}
