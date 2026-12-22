import http from "k6/http";
import { check } from "k6";
import { BASE_URL, assertSyntheticLoadHeader } from "./common.js";

export const options = {
  scenarios: {
    burst_recovery: {
      executor: "ramping-arrival-rate",
      startRate: 100,
      timeUnit: "1s",
      preAllocatedVUs: 80,
      maxVUs: 400,
      stages: [
        { duration: "2m", target: 100 },
        { duration: "10s", target: 200 },
        { duration: "60s", target: 200 },
        { duration: "10s", target: 100 },
        { duration: "5m", target: 100 }
      ]
    }
  },
  thresholds: {
    http_req_failed: ["rate<0.02"]
  }
};

export function setup() {
  assertSyntheticLoadHeader(http.get(`${BASE_URL}/health/live`));
}

export default function () {
  const res = http.get(`${BASE_URL}/health/ready`);
  check(res, { "no 5xx": (r) => r.status < 500 });
}
