import { Module } from "@nestjs/common";
import { InstitutionController, OpsTenantsController } from "./api/tenant.controller.js";

@Module({
  controllers: [OpsTenantsController, InstitutionController]
})
export class TenantModule {}
