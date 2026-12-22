import { Module } from "@nestjs/common";
import { ProviderController } from "./api/provider.controller.js";
import { ProviderFacade } from "./application/provider.facade.js";
import { ProviderService } from "./application/provider.service.js";
import { ProviderRepository } from "./infrastructure/provider.repository.js";

@Module({
  controllers: [ProviderController],
  providers: [ProviderRepository, ProviderService, ProviderFacade],
  exports: [ProviderFacade]
})
export class ProviderModule {}
