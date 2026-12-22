import { AsyncLocalStorage } from "node:async_hooks";
import { generateUuidV7, isValidUuid } from "@ap-care/shared";

export interface RequestCorrelationContext {
  readonly correlationId: string;
}

const correlationStorage = new AsyncLocalStorage<RequestCorrelationContext>();

/**
 * Accepts an incoming correlation ID ONLY if it is a valid UUID
 * (prevents log injection and malformed UUID database errors — F-06).
 */
export function resolveSafeCorrelationId(incoming: string | undefined): string {
  if (typeof incoming === "string") {
    const trimmed = incoming.trim();
    if (isValidUuid(trimmed)) {
      return trimmed;
    }
  }
  return generateUuidV7();
}

export function enterCorrelation(incoming: string | undefined): string {
  const safeId = resolveSafeCorrelationId(incoming);
  correlationStorage.enterWith({ correlationId: safeId });
  return safeId;
}

export function runWithCorrelation<T>(correlationId: string | undefined, fn: () => T): T {
  const safeId = resolveSafeCorrelationId(correlationId);
  return correlationStorage.run({ correlationId: safeId }, fn);
}

export function getCorrelationId(): string {
  return correlationStorage.getStore()?.correlationId ?? generateUuidV7();
}
