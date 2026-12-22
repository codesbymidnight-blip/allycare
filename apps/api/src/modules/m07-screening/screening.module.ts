import { Module } from "@nestjs/common";
import { ProgrammeModule } from "../m03-programme/programme.module.js";
import { OnboardingModule } from "../m04-onboarding/onboarding.module.js";
import { SchedulingModule } from "../m06-scheduling/scheduling.module.js";
import { ScreeningController } from "./api/screening.controller.js";
import { ScreeningFacade } from "./application/screening.facade.js";
import { ScreeningService } from "./application/screening.service.js";
import { ScreeningRepository } from "./infrastructure/screening.repository.js";

@Module({
  imports: [ProgrammeModule, OnboardingModule, SchedulingModule],
  controllers: [ScreeningController],
  providers: [ScreeningRepository, ScreeningService, ScreeningFacade],
  exports: [ScreeningFacade]
})
export class ScreeningModule {}
