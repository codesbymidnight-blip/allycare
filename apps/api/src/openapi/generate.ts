import "reflect-metadata";
import { readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { NestFactory } from "@nestjs/core";
import { FastifyAdapter, type NestFastifyApplication } from "@nestjs/platform-fastify";
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger";
import { AppModule } from "../app.module.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUTPUT_PATH = join(__dirname, "..", "..", "openapi.json");

export async function generateOpenApiJson(): Promise<string> {
  const app = await NestFactory.create<NestFastifyApplication>(AppModule, new FastifyAdapter(), {
    logger: false
  });
  await app.init();

  const config = new DocumentBuilder()
    .setTitle("AP Care API")
    .setDescription(
      "Multi-tenant digital healthcare coordination platform API (/api/v1). Synthetic data only prior to Gate B."
    )
    .setVersion("0.1.0")
    .addCookieAuth("ap_care_session")
    .build();

  const doc = SwaggerModule.createDocument(app, config, { deepScanRoutes: true });
  await app.close();
  return `${JSON.stringify(doc, null, 2)}\n`;
}

async function run(): Promise<void> {
  const mode = process.argv.includes("--check") ? "check" : "write";
  const generated = await generateOpenApiJson();

  if (mode === "check") {
    const existing = (await readFile(OUTPUT_PATH, "utf8")).replace(/\r\n/g, "\n");
    if (existing !== generated) {
      console.error("OPENAPI DRIFT DETECTED: run `pnpm openapi:generate` and commit updated apps/api/openapi.json.");
      process.exit(1);
    }
    console.log("OpenAPI 3.1 contract check PASSED (zero drift).");
  } else {
    await writeFile(OUTPUT_PATH, generated, "utf8");
    console.log(`Wrote OpenAPI contract to ${OUTPUT_PATH}`);
  }
}

run().catch((err: unknown) => {
  console.error("OpenAPI generation failed:", err);
  process.exit(1);
});
