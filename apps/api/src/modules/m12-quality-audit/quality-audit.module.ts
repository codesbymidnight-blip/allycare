import { Module } from "@nestjs/common";
import { AuditController } from "./api/audit.controller.js";
import { QaSupportController } from "./api/qa-support.controller.js";
import { AuditService } from "./application/audit.service.js";
import { QaSupportService } from "./application/qa-support.service.js";
import { AuditRepository } from "./infrastructure/audit.repository.js";
import { QaSupportRepository } from "./infrastructure/qa-support.repository.js";

@Module({
  controllers: [AuditController, QaSupportController],
  providers: [AuditRepository, AuditService, QaSupportRepository, QaSupportService]
})
export class QualityAuditModule {}
