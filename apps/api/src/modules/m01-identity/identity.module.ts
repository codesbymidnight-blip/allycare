import { Global, Module } from "@nestjs/common";
import { AuthController } from "./api/auth.controller.js";
import { AuthGuard } from "./api/auth.guard.js";
import { MembershipsController } from "./api/memberships.controller.js";
import { AuthService } from "./application/auth.service.js";
import { AuthRepository } from "./infrastructure/auth.repository.js";
import { MembershipRepository } from "./infrastructure/membership.repository.js";

@Global()
@Module({
  controllers: [AuthController, MembershipsController],
  providers: [AuthRepository, MembershipRepository, AuthService, AuthGuard],
  exports: [AuthRepository, AuthGuard, AuthService]
})
export class IdentityModule {}
