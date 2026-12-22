import { Module } from "@nestjs/common";
import { InstitutionController, OpsTenantsController } from "./api/tenant.controller.js";
import { TenantService } from "./application/tenant.service.js";
import { TenantRepository } from "./infrastructure/tenant.repository.js";

@Module({
  controllers: [OpsTenantsController, InstitutionController],
  providers: [TenantRepository, TenantService]
})
export class TenantModule {}
