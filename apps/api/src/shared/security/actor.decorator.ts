import { createParamDecorator, type ExecutionContext } from "@nestjs/common";
import type { FastifyRequest } from "fastify";
import type { SessionActor } from "./policy.engine.js";

export interface AuthenticatedSessionMeta {
  readonly sessionId: string;
  readonly tokenHash: string;
  readonly activeMembershipId: string | null;
  readonly mfaRequired: boolean;
}

export type AuthenticatedRequest = FastifyRequest & {
  actor?: SessionActor;
  sessionMeta?: AuthenticatedSessionMeta;
};

export const CurrentActor = createParamDecorator((_data: unknown, ctx: ExecutionContext): SessionActor => {
  const req = ctx.switchToHttp().getRequest<AuthenticatedRequest>();
  if (!req.actor) {
    throw new Error("CurrentActor decorator requires AuthGuard.");
  }
  return req.actor;
});
