import "reflect-metadata";
import cookie from "@fastify/cookie";
import helmet from "@fastify/helmet";
import { NestFactory } from "@nestjs/core";
import { FastifyAdapter, type NestFastifyApplication } from "@nestjs/platform-fastify";
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger";
import { AppModule } from "./app.module.js";
import { loadEnv } from "./shared/config/env.js";
import { ProblemDetailsFilter } from "./shared/errors/problem-details.filter.js";
import { registerRawBodyJsonParser } from "./shared/http/raw-body.js";
import { enterCorrelation } from "./shared/observability/correlation.js";
import { createRedactedLogger } from "./shared/observability/logger.js";

export function buildOpenApiDocument(app: NestFastifyApplication) {
  const config = new DocumentBuilder()
    .setTitle("AP Care API")
    .setDescription(
      "Multi-tenant digital healthcare coordination platform API (/api/v1). Synthetic data only prior to Gate B."
    )
    .setVersion("0.2.0")
    .addCookieAuth("ap_care_session")
    .build();

  return SwaggerModule.createDocument(app, config, {
    deepScanRoutes: true
  });
}

async function bootstrap(): Promise<void> {
  const env = loadEnv();
  const logger = createRedactedLogger({ level: env.LOG_LEVEL });
  const fastifyAdapter = new FastifyAdapter({ bodyLimit: 1_048_576 });

  const app = await NestFactory.create<NestFastifyApplication>(AppModule, fastifyAdapter, {
    logger: false
  });

  const fastifyInstance = app.getHttpAdapter().getInstance();
  // @fastify/cookie augments FastifyInstance types across Nest's FastifyAdapter generics.
  await app.register(helmet as unknown as Parameters<typeof app.register>[0], {
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        frameAncestors: ["'none'"],
        baseUri: ["'self'"],
        formAction: ["'self'"]
      }
    },
    noSniff: true,
    referrerPolicy: { policy: "no-referrer" }
  });
  await app.register(cookie as unknown as Parameters<typeof app.register>[0], {
    secret: env.SESSION_SECRET
  });

  app.enableCors({
    origin: env.WEB_ORIGIN,
    credentials: true,
    allowedHeaders: ["content-type", "x-csrf-token", "x-correlation-id", "idempotency-key"],
    methods: ["GET", "POST", "PATCH", "PUT", "DELETE", "OPTIONS"]
  });

  app.useGlobalFilters(new ProblemDetailsFilter(logger));

  fastifyInstance.addHook("onRequest", (req, reply, done) => {
    const incoming =
      typeof req.headers["x-correlation-id"] === "string" ? req.headers["x-correlation-id"] : undefined;
    const safeId = enterCorrelation(incoming);
    reply.header("x-correlation-id", safeId);
    if (env.APP_ENV !== "production") {
      // Load-testing safety guard (QA-008 §3): k6 scripts abort if this header is absent.
      reply.header("x-ally-env", "synthetic-load");
    }
    done();
  });

  const openApiDoc = buildOpenApiDocument(app);
  if (env.APP_ENV !== "production") {
    // Serve OpenAPI JSON directly without requiring @fastify/static for Swagger UI assets.
    fastifyInstance.get("/api/docs-json", async () => openApiDoc);
  }

  await app.init();
  registerRawBodyJsonParser(app);
  await app.listen(env.API_PORT, env.API_HOST);
  logger.info({ port: env.API_PORT, appEnv: env.APP_ENV }, "AP Care API listening");
}

bootstrap().catch((err: unknown) => {
  console.error("API bootstrap failed:", err);
  process.exit(1);
});
