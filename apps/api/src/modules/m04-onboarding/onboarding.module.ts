import { Module } from "@nestjs/common";
import { OnboardingController } from "./api/onboarding.controller.js";
import { OnboardingFacade } from "./application/onboarding.facade.js";
import { OnboardingService } from "./application/onboarding.service.js";
import { OnboardingRepository } from "./infrastructure/onboarding.repository.js";

@Module({
  controllers: [OnboardingController],
  providers: [OnboardingRepository, OnboardingService, OnboardingFacade],
  exports: [OnboardingFacade]
})
export class OnboardingModule {}
