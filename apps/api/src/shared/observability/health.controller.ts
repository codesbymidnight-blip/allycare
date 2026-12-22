import { Controller, Get, Inject, ServiceUnavailableException } from "@nestjs/common";
import { ApiOperation, ApiTags } from "@nestjs/swagger";
import { utcNowIso } from "@ap-care/shared";
import { sql } from "drizzle-orm";
import { DatabaseService } from "../database/database.service.js";

@ApiTags("health")
@Controller("health")
export class HealthController {
  constructor(@Inject(DatabaseService) private readonly dbService: DatabaseService) {}

  @Get("live")
  @ApiOperation({ summary: "Lightweight liveness probe (no DB check)" })
  live() {
    return { status: "ok", timestamp: utcNowIso() };
  }

  @Get("ready")
  @ApiOperation({ summary: "Readiness probe verifying PostgreSQL connectivity without leaking internals" })
  async ready() {
    try {
      await this.dbService.getAppConnection().db.execute(sql`SELECT 1`);
      return { status: "ready", database: "ok", timestamp: utcNowIso() };
    } catch {
      throw new ServiceUnavailableException({
        status: "not_ready",
        database: "unavailable",
        timestamp: utcNowIso()
      });
    }
  }
}
