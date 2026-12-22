import { Module } from "@nestjs/common";
import { AuditController } from "./api/audit.controller.js";
import { AuditService } from "./application/audit.service.js";
import { AuditRepository } from "./infrastructure/audit.repository.js";

@Module({
  controllers: [AuditController],
  providers: [AuditRepository, AuditService]
})
export class QualityAuditModule {}
