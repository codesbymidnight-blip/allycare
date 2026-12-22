import { fail } from "k6";

export const BASE_URL = __ENV.BASE_URL || "http://127.0.0.1:3001";

/**
 * Mandatory QA-008 §3 safety guard: aborts immediately if ever aimed at production.
 */
export function assertSyntheticLoadHeader(res) {
  const marker = res.headers["X-Ally-Env"] || res.headers["x-ally-env"];
  if (marker !== "synthetic-load") {
    fail(
      `SAFETY ABORT: Target ${BASE_URL} did not return X-Ally-Env: synthetic-load (got '${marker}'). Refusing to run load test.`
    );
  }
}
