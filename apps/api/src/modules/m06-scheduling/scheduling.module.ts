import { Module } from "@nestjs/common";
import { ProgrammeModule } from "../m03-programme/programme.module.js";
import { OnboardingModule } from "../m04-onboarding/onboarding.module.js";
import { SchedulingController } from "./api/scheduling.controller.js";
import { SchedulingFacade } from "./application/scheduling.facade.js";
import { SchedulingService } from "./application/scheduling.service.js";
import { SchedulingRepository } from "./infrastructure/scheduling.repository.js";

@Module({
  imports: [ProgrammeModule, OnboardingModule],
  controllers: [SchedulingController],
  providers: [SchedulingRepository, SchedulingService, SchedulingFacade],
  exports: [SchedulingFacade]
})
export class SchedulingModule {}
