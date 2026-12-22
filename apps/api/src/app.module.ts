import { Module } from "@nestjs/common";
import { IdentityModule } from "./modules/m01-identity/identity.module.js";
import { TenantModule } from "./modules/m02-tenant/tenant.module.js";
import { ProgrammeModule } from "./modules/m03-programme/programme.module.js";
import { OnboardingModule } from "./modules/m04-onboarding/onboarding.module.js";
import { ProviderModule } from "./modules/m05-provider/provider.module.js";
import { SchedulingModule } from "./modules/m06-scheduling/scheduling.module.js";
import { ScreeningModule } from "./modules/m07-screening/screening.module.js";
import { ResultsModule } from "./modules/m08-results/results.module.js";
import { FinanceModule } from "./modules/m09-finance/finance.module.js";
import { CommsModule } from "./modules/m10-comms/comms.module.js";
import { ReportingModule } from "./modules/m11-reporting/reporting.module.js";
import { QualityAuditModule } from "./modules/m12-quality-audit/quality-audit.module.js";
import { DatabaseModule } from "./shared/database/database.module.js";
import { HealthController } from "./shared/observability/health.controller.js";

@Module({
  imports: [
    DatabaseModule,
    IdentityModule,
    TenantModule,
    ProviderModule,
    ProgrammeModule,
    OnboardingModule,
    SchedulingModule,
    ScreeningModule,
    ResultsModule,
    FinanceModule,
    CommsModule,
    ReportingModule,
    QualityAuditModule
  ],
  controllers: [HealthController]
})
export class AppModule {}
