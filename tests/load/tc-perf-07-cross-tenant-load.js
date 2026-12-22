import http from "k6/http";
import { check } from "k6";
import { BASE_URL, assertSyntheticLoadHeader } from "./common.js";

export const options = {
  vus: Number(__ENV.VUS || 25),
  duration: __ENV.DURATION || "1m"
};

export function setup() {
  assertSyntheticLoadHeader(http.get(`${BASE_URL}/health/live`));
}

export default function () {
  const res = http.get(`${BASE_URL}/api/v1/institution/analytics/cohorts`, {
    headers: {
      Cookie: __ENV.TENANT_B_COOKIE || "",
      "X-Tenant-Id": "01950000-0000-7000-8000-000000000001"
    }
  });
  check(res, {
    "no tenant A leak": (r) => !String(r.body || "").includes("TEN-SYN-A"),
    "no 5xx": (r) => r.status < 500
  });
}
