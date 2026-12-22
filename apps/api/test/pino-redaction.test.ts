import { Writable } from "node:stream";
import { describe, expect, it } from "vitest";
import { createRedactedLogger } from "../src/shared/observability/logger.js";

describe("Pino structured log redaction (SEC-007 / NFR-004 / F-09)", () => {
  it("strips passwords, tokens, matric numbers, clinical results, card fields, snake_case & depth-2 nested fields", () => {
    const chunks: string[] = [];
    const dest = new Writable({
      write(chunk, _enc, cb) {
        chunks.push(chunk.toString("utf8"));
        cb();
      }
    });

    const logger = createRedactedLogger({ level: "info", destination: dest });
    logger.info(
      {
        password: "SecretPassword123!",
        password_hash: "$argon2id$canary",
        token: "eyJhbGciOiJIUzI1NiJ9.canary",
        matricNumber: "SYN/2026/0001",
        resultValue: "presumptive_positive",
        result_value: "negative-canary",
        analyte: "THC-CANARY",
        pan: "4111111111111111",
        cvv: "999",
        bvn: "22222222222",
        nested: {
          email: "syn.canary@example.invalid",
          phone: "+2348000000000",
          deep: {
            email: "deep.canary@example.invalid",
            dob: "2000-01-01"
          }
        },
        res: {
          headers: {
            "set-cookie": "ap_care_session=secret-cookie-canary"
          }
        },
        safeAction: "ORDER_VIEWED"
      },
      "audit test"
    );

    const output = chunks.join("");
    expect(output).toContain("[REDACTED]");
    expect(output).toContain("ORDER_VIEWED");
    expect(output).not.toContain("SecretPassword123!");
    expect(output).not.toContain("$argon2id$canary");
    expect(output).not.toContain("eyJhbGciOiJIUzI1NiJ9.canary");
    expect(output).not.toContain("SYN/2026/0001");
    expect(output).not.toContain("negative-canary");
    expect(output).not.toContain("THC-CANARY");
    expect(output).not.toContain("4111111111111111");
    expect(output).not.toContain("22222222222");
    expect(output).not.toContain("syn.canary@example.invalid");
    expect(output).not.toContain("deep.canary@example.invalid");
    expect(output).not.toContain("2000-01-01");
    expect(output).not.toContain("secret-cookie-canary");
  });
});
