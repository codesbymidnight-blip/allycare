import { Controller, Get } from "@nestjs/common";
import { ApiOperation, ApiTags } from "@nestjs/swagger";
import { utcNowIso } from "@ap-care/shared";

@ApiTags("health")
@Controller("health")
export class HealthController {
  @Get("live")
  @ApiOperation({ summary: "Lightweight liveness probe (no DB check)" })
  live() {
    return { status: "ok", timestamp: utcNowIso() };
  }

  @Get("ready")
  @ApiOperation({ summary: "Readiness probe (reports service status without leaking internals)" })
  ready() {
    return { status: "ready", timestamp: utcNowIso() };
  }
}
