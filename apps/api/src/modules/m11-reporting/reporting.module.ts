import { Module } from "@nestjs/common";
import { ReportingController } from "./api/reporting.controller.js";
import { ReportingService } from "./application/reporting.service.js";
import { ReportingRepository } from "./infrastructure/reporting.repository.js";

@Module({
  controllers: [ReportingController],
  providers: [ReportingRepository, ReportingService],
  exports: [ReportingService]
})
export class ReportingModule {}
