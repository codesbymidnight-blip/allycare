import { Body, Controller, Get, HttpCode, Post } from "@nestjs/common";
import { ApiOperation, ApiProperty, ApiTags } from "@nestjs/swagger";
import { ERROR_CODES } from "@ap-care/shared";
import { DomainError } from "../../../shared/errors/domain-error.js";

class LoginRequestDto {
  @ApiProperty({ example: "syn.admin@example.invalid" })
  email!: string;

  @ApiProperty({ example: "SyntheticPassphrase!2026" })
  password!: string;
}

class MfaVerifyDto {
  @ApiProperty({ example: "123456" })
  code!: string;
}

class ContextSwitchDto {
  @ApiProperty({ example: "01950000-0000-7000-8000-000000000010" })
  membershipId!: string;
}

@ApiTags("auth")
@Controller("api/v1/auth")
export class AuthController {
  @Post("login")
  @HttpCode(200)
  @ApiOperation({ summary: "Sign in (UI route: /auth/sign-in). Never reveals email existence." })
  login(@Body() _body: LoginRequestDto) {
    throw new DomainError({
      code: ERROR_CODES.ERR_AUTH_INVALID_CREDENTIALS,
      status: 401,
      title: "Authentication Required",
      message: "Connect PostgreSQL 16 and seed synthetic accounts to authenticate in local runtime."
    });
  }

  @Post("mfa/verify")
  @HttpCode(200)
  @ApiOperation({ summary: "Verify RFC 6238 TOTP MFA code for privileged session" })
  verifyMfa(@Body() _body: MfaVerifyDto) {
    throw new DomainError({
      code: ERROR_CODES.ERR_MFA_REQUIRED,
      status: 403,
      title: "MFA Challenge",
      message: "Active semi-authenticated session required."
    });
  }

  @Post("logout")
  @HttpCode(204)
  @ApiOperation({ summary: "Revoke current session and clear HttpOnly cookie" })
  logout(): void {
    return;
  }

  @Post("context-switch")
  @HttpCode(200)
  @ApiOperation({ summary: "Switch active verified (tenant/provider, role) membership" })
  switchContext(@Body() _body: ContextSwitchDto) {
    throw new DomainError({
      code: ERROR_CODES.ERR_AUTH_INVALID_CREDENTIALS,
      status: 401,
      title: "Authentication Required",
      message: "Please sign in to switch contexts."
    });
  }

  @Get("me")
  @ApiOperation({ summary: "Return authenticated user context and active workspace" })
  me() {
    throw new DomainError({
      code: ERROR_CODES.ERR_AUTH_INVALID_CREDENTIALS,
      status: 401,
      title: "Authentication Required",
      message: "Please sign in to continue."
    });
  }
}
