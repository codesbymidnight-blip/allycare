import "reflect-metadata";
import { describe, expect, it } from "vitest";
import { NestFactory } from "@nestjs/core";
import { FastifyAdapter, type NestFastifyApplication } from "@nestjs/platform-fastify";
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger";
import { AppModule } from "../src/app.module.js";

describe("OpenAPI 3.1 contract alignment (DEC-025)", () => {
  it("exposes canonical Phase 1 routes and ZERO legacy /api/v1/university/* paths", async () => {
    const app = await NestFactory.create<NestFastifyApplication>(AppModule, new FastifyAdapter(), {
      logger: false
    });
    await app.init();

    const doc = SwaggerModule.createDocument(
      app,
      new DocumentBuilder().setTitle("AP Care API").setVersion("0.1.0").build(),
      { deepScanRoutes: true }
    );
    await app.close();

    const paths = Object.keys(doc.paths);
    expect(paths).toContain("/health/live");
    expect(paths).toContain("/api/v1/auth/login");
    expect(paths).toContain("/api/v1/institution/org-units");
    expect(paths).toContain("/api/v1/institution/config");
    expect(paths).toContain("/api/v1/ops/tenants");
    expect(paths).toContain("/api/v1/qa/audit-logs");
    expect(paths.some((p) => p.includes("/university/"))).toBe(false);
  });
});
