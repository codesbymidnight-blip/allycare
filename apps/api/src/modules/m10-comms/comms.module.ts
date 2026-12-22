import { Module } from "@nestjs/common";
import { CommsController } from "./api/comms.controller.js";
import { CommsService } from "./application/comms.service.js";
import { CommsRepository } from "./infrastructure/comms.repository.js";
import { MockNotificationAdapter } from "./infrastructure/mock-notification.adapter.js";

@Module({
  controllers: [CommsController],
  providers: [CommsRepository, MockNotificationAdapter, CommsService],
  exports: [CommsService]
})
export class CommsModule {}
