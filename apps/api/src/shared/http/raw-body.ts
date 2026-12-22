import type { NestFastifyApplication } from "@nestjs/platform-fastify";
import type { FastifyRequest } from "fastify";

export type RawBodyRequest = FastifyRequest & {
  rawBody?: Buffer;
};

/**
 * Registers a Fastify `application/json` content-type parser that preserves
 * exact raw request bytes on `req.rawBody` for constant-time HMAC webhook verification
 * without interfering with normal JSON body parsing (`PAYMENT_ARCHITECTURE.md` §2.1).
 */
export function registerRawBodyJsonParser(app: NestFastifyApplication): void {
  const fastify = app.getHttpAdapter().getInstance();
  fastify.removeContentTypeParser("application/json");
  fastify.addContentTypeParser("application/json", { parseAs: "buffer" }, (req, body, done) => {
    const raw = Buffer.isBuffer(body) ? body : Buffer.from(String(body), "utf8");
    (req as unknown as RawBodyRequest).rawBody = raw;
    if (raw.length === 0) {
      done(null, undefined);
      return;
    }
    try {
      const parsed: unknown = JSON.parse(raw.toString("utf8"));
      done(null, parsed);
    } catch (err) {
      const parseErr = err instanceof Error ? err : new Error("Invalid JSON body");
      (parseErr as Error & { statusCode?: number }).statusCode = 400;
      done(parseErr, undefined);
    }
  });
}
