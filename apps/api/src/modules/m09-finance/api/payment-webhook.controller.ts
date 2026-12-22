import { Controller, Headers, HttpCode, Inject, Param, Post, Req } from "@nestjs/common";
import { ApiOperation, ApiTags } from "@nestjs/swagger";
import type { RawBodyRequest } from "../../../shared/http/raw-body.js";
import { FinanceService } from "../application/finance.service.js";

/**
 * Payment Webhook Ingress Controller (`PAYMENT_ARCHITECTURE.md` §2.1).
 * Intentionally excludes browser `AuthGuard`/`CsrfGuard`; authenticated STRICTLY
 * via constant-time HMAC-SHA512 signature verification over exact raw request bytes.
 */
@ApiTags("webhooks")
@Controller("api/v1/webhooks/payments")
export class PaymentWebhookController {
  constructor(@Inject(FinanceService) private readonly service: FinanceService) {}

  @Post(":provider")
  @HttpCode(200)
  @ApiOperation({ summary: "Verify HMAC-SHA512 PSP webhook & post atomic balanced ledger journals" })
  handleWebhook(
    @Param("provider") provider: string,
    @Req() req: RawBodyRequest,
    @Headers("x-ap-care-signature") signature?: string
  ) {
    const rawBody = req.rawBody ?? Buffer.from(JSON.stringify(req.body ?? {}), "utf8");
    return this.service.handleWebhook(provider, rawBody, signature);
  }
}
