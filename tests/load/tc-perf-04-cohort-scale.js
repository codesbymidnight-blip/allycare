import http from "k6/http";
import { check } from "k6";
import { BASE_URL, assertSyntheticLoadHeader } from "./common.js";

export const options = {
  vus: Number(__ENV.VUS || 20),
  duration: __ENV.DURATION || "2m",
  thresholds: {
    http_req_failed: ["rate<0.01"]
  }
};

export function setup() {
  assertSyntheticLoadHeader(http.get(`${BASE_URL}/health/live`));
}

export default function () {
  const headers = __ENV.SESSION_COOKIE ? { Cookie: __ENV.SESSION_COOKIE } : {};
  const res = http.get(`${BASE_URL}/api/v1/institution/analytics/cohorts`, { headers });
  check(res, {
    "no 5xx": (r) => r.status < 500,
    "auth or ok": (r) => r.status === 200 || r.status === 401
  });
}
