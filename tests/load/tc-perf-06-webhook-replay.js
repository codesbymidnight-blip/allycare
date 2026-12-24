import http from "k6/http";
import { check } from "k6";
import { BASE_URL, assertSyntheticLoadHeader } from "./common.js";

export const options = {
  vus: Number(__ENV.VUS || 20),
  iterations: Number(__ENV.ITERATIONS || 60)
};

export function setup() {
  assertSyntheticLoadHeader(http.get(`${BASE_URL}/health/live`));
}

export default function () {
  const res = http.post(
    `${BASE_URL}/api/v1/webhooks/payments/sandbox_paystack`,
    __ENV.WEBHOOK_BODY || JSON.stringify({ event: "charge.success", data: { reference: "syn-replay" } }),
    {
      headers: {
        "Content-Type": "application/json",
        "X-AP-Care-Signature": __ENV.WEBHOOK_SIG || "0".repeat(128)
      }
    }
  );
  check(res, { "no 5xx on replay": (r) => r.status < 500 });
}
