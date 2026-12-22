import { Module } from "@nestjs/common";
import { IdentityModule } from "./modules/m01-identity/identity.module.js";
import { TenantModule } from "./modules/m02-tenant/tenant.module.js";
import { QualityAuditModule } from "./modules/m12-quality-audit/quality-audit.module.js";
import { HealthController } from "./shared/observability/health.controller.js";

@Module({
  imports: [IdentityModule, TenantModule, QualityAuditModule],
  controllers: [HealthController]
})
export class AppModule {}
