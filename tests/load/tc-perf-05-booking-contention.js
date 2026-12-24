import http from "k6/http";
import { check } from "k6";
import { BASE_URL, assertSyntheticLoadHeader } from "./common.js";

export const options = {
  vus: Number(__ENV.VUS || 50),
  iterations: Number(__ENV.ITERATIONS || 50)
};

export function setup() {
  assertSyntheticLoadHeader(http.get(`${BASE_URL}/health/live`));
}

export default function () {
  const payload = JSON.stringify({
    slotId: __ENV.SLOT_ID || "00000000-0000-7000-8000-000000000000",
    programmeVersionId: __ENV.PROG_VER_ID || "00000000-0000-7000-8000-000000000000"
  });
  const res = http.post(`${BASE_URL}/api/v1/student/appointments`, payload, {
    headers: {
      "Content-Type": "application/json",
      Cookie: __ENV.SESSION_COOKIE || "",
      "X-CSRF-Token": __ENV.CSRF_TOKEN || ""
    }
  });
  // Hard invariant: only 201 (seat won), 409 (slot full), or 401/403 (unauth) allowed — NEVER 5xx!
  check(res, { "no 5xx on race": (r) => r.status < 500 });
}
