import { Body, Controller, Get, HttpCode, Inject, Post, Req, Res, UseGuards } from "@nestjs/common";
import { ApiOperation, ApiProperty, ApiTags } from "@nestjs/swagger";
import type { FastifyReply } from "fastify";
import { loadEnv } from "../../../shared/config/env.js";
import {
  CurrentActor,
  type AuthenticatedRequest
} from "../../../shared/security/actor.decorator.js";
import { AuthGuard } from "../../../shared/security/auth.guard.js";
import { CsrfGuard } from "../../../shared/security/csrf.guard.js";
import type { SessionActor } from "../../../shared/security/policy.engine.js";
import { AuthService, type IssuedSessionCookies } from "../application/auth.service.js";

class LoginRequestDto {
  @ApiProperty({ example: "syn.admin.a@example.invalid" })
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
  private readonly env = loadEnv();

  constructor(@Inject(AuthService) private readonly authService: AuthService) {}

  private setSessionCookies(reply: FastifyReply, cookies: IssuedSessionCookies): void {
    const secure = this.env.APP_ENV === "production";
    const replyWithCookies = reply as FastifyReply & {
      setCookie: (name: string, value: string, opts: Record<string, unknown>) => void;
    };
    replyWithCookies.setCookie(this.env.SESSION_COOKIE_NAME, cookies.rawSessionToken, {
      httpOnly: true,
      secure,
      sameSite: "lax",
      path: "/",
      expires: cookies.expiresAtUtc
    });
    replyWithCookies.setCookie(this.env.CSRF_COOKIE_NAME, cookies.rawCsrfToken, {
      httpOnly: false,
      secure,
      sameSite: "lax",
      path: "/",
      expires: cookies.expiresAtUtc
    });
  }

  private clearSessionCookies(reply: FastifyReply): void {
    const replyWithCookies = reply as FastifyReply & {
      clearCookie: (name: string, opts: Record<string, unknown>) => void;
    };
    replyWithCookies.clearCookie(this.env.SESSION_COOKIE_NAME, { path: "/" });
    replyWithCookies.clearCookie(this.env.CSRF_COOKIE_NAME, { path: "/" });
  }

  @Post("login")
  @HttpCode(200)
  @ApiOperation({ summary: "Sign in (UI route: /auth/sign-in). Never reveals email existence." })
  async login(
    @Body() body: LoginRequestDto,
    @Req() req: AuthenticatedRequest,
    @Res({ passthrough: true }) reply: FastifyReply
  ) {
    const result = await this.authService.login(body, req.ip ?? "unknown");
    this.setSessionCookies(reply, result.cookies);
    return {
      user: result.user,
      csrfToken: result.cookies.rawCsrfToken
    };
  }

  @Post("mfa/verify")
  @HttpCode(200)
  @UseGuards(AuthGuard, CsrfGuard)
  @ApiOperation({ summary: "Verify RFC 6238 TOTP MFA code for privileged session" })
  async verifyMfa(
    @CurrentActor() actor: SessionActor,
    @Req() req: AuthenticatedRequest,
    @Body() body: MfaVerifyDto,
    @Res({ passthrough: true }) reply: FastifyReply
  ) {
    const result = await this.authService.verifyMfa(actor, req.sessionMeta!.sessionId, body);
    this.setSessionCookies(reply, result.cookies);
    return {
      mfaVerified: result.mfaVerified,
      csrfToken: result.cookies.rawCsrfToken
    };
  }

  @Post("logout")
  @HttpCode(204)
  @UseGuards(AuthGuard, CsrfGuard)
  @ApiOperation({ summary: "Revoke current session and clear HttpOnly cookie" })
  async logout(
    @CurrentActor() actor: SessionActor,
    @Req() req: AuthenticatedRequest,
    @Res({ passthrough: true }) reply: FastifyReply
  ): Promise<void> {
    await this.authService.logout(req.sessionMeta?.sessionId, actor);
    this.clearSessionCookies(reply);
  }

  @Post("context-switch")
  @HttpCode(200)
  @UseGuards(AuthGuard, CsrfGuard)
  @ApiOperation({ summary: "Switch active verified (tenant/provider, role) membership" })
  async switchContext(
    @CurrentActor() actor: SessionActor,
    @Req() req: AuthenticatedRequest,
    @Body() body: ContextSwitchDto,
    @Res({ passthrough: true }) reply: FastifyReply
  ) {
    const result = await this.authService.switchContext(actor, req.sessionMeta!.sessionId, body);
    this.setSessionCookies(reply, result.cookies);
    return {
      activeMembershipId: result.activeMembershipId,
      activeTenantId: result.activeTenantId,
      activeRole: result.activeRole,
      csrfToken: result.cookies.rawCsrfToken
    };
  }

  @Get("me")
  @UseGuards(AuthGuard)
  @ApiOperation({ summary: "Return authenticated user context and active workspace" })
  async me(@CurrentActor() actor: SessionActor) {
    return this.authService.getMe(actor);
  }
}
