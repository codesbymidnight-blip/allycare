import { Global, Module } from "@nestjs/common";
import { DatabaseService } from "./database.service.js";
import { PolicyEngine } from "../security/policy.engine.js";
import { PasswordService } from "../security/password.service.js";
import { TotpService } from "../security/totp.service.js";
import { RateLimitService } from "../security/rate-limit.service.js";

@Global()
@Module({
  providers: [DatabaseService, PolicyEngine, PasswordService, TotpService, RateLimitService],
  exports: [DatabaseService, PolicyEngine, PasswordService, TotpService, RateLimitService]
})
export class DatabaseModule {}
