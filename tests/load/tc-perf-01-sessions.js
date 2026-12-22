import http from "k6/http";
import { check, sleep } from "k6";
import { BASE_URL, assertSyntheticLoadHeader } from "./common.js";

export const options = {
  stages: [
    { duration: "1m", target: Number(__ENV.VUS || 500) },
    { duration: __ENV.DURATION || "15m", target: Number(__ENV.VUS || 500) },
    { duration: "30s", target: 0 }
  ],
  thresholds: {
    http_req_failed: ["rate<0.01"],
    http_req_duration: ["p(95)<500"]
  }
};

export function setup() {
  const probe = http.get(`${BASE_URL}/health/live`);
  assertSyntheticLoadHeader(probe);
}

export default function () {
  const res = http.get(`${BASE_URL}/health/ready`);
  check(res, { "ready 200": (r) => r.status === 200 });
  sleep(1);
}
