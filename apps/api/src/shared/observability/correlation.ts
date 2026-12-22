import { AsyncLocalStorage } from "node:async_hooks";
import { generateUuidV7 } from "@ap-care/shared";

export interface RequestCorrelationContext {
  readonly correlationId: string;
}

const correlationStorage = new AsyncLocalStorage<RequestCorrelationContext>();

export function runWithCorrelation<T>(correlationId: string | undefined, fn: () => T): T {
  const safeId = correlationId && correlationId.trim().length > 0 ? correlationId.trim() : generateUuidV7();
  return correlationStorage.run({ correlationId: safeId }, fn);
}

export function getCorrelationId(): string {
  return correlationStorage.getStore()?.correlationId ?? generateUuidV7();
}
