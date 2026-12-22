import { Global, Module } from "@nestjs/common";
import { SESSION_VALIDATOR_TOKEN } from "../../shared/security/session-validator.port.js";
import { AuthController } from "./api/auth.controller.js";
import { MembershipsController } from "./api/memberships.controller.js";
import { AuthService } from "./application/auth.service.js";
import { AuthRepository } from "./infrastructure/auth.repository.js";
import { MembershipRepository } from "./infrastructure/membership.repository.js";

@Global()
@Module({
  controllers: [AuthController, MembershipsController],
  providers: [
    AuthRepository,
    MembershipRepository,
    AuthService,
    { provide: SESSION_VALIDATOR_TOKEN, useExisting: AuthRepository }
  ],
  exports: [AuthRepository, AuthService, SESSION_VALIDATOR_TOKEN]
})
export class IdentityModule {}
