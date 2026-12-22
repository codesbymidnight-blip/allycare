import { Global, Module } from "@nestjs/common";
import { DatabaseService } from "./database.service.js";
import { PolicyEngine } from "../security/policy.engine.js";
import { PasswordService } from "../security/password.service.js";
import { TotpService } from "../security/totp.service.js";
import { KmsEnvelopeService } from "../security/kms-envelope.service.js";
import { RateLimitService } from "../security/rate-limit.service.js";
import { RedisSecurityStore } from "../security/redis-store.service.js";

@Global()
@Module({
  providers: [
    DatabaseService,
    PolicyEngine,
    PasswordService,
    TotpService,
    KmsEnvelopeService,
    RedisSecurityStore,
    RateLimitService
  ],
  exports: [
    DatabaseService,
    PolicyEngine,
    PasswordService,
    TotpService,
    KmsEnvelopeService,
    RedisSecurityStore,
    RateLimitService
  ]
})
export class DatabaseModule {}
