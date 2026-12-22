import { Module } from "@nestjs/common";
import { ProviderModule } from "../m05-provider/provider.module.js";
import { ProgrammeController } from "./api/programme.controller.js";
import { ProgrammeFacade } from "./application/programme.facade.js";
import { ProgrammeService } from "./application/programme.service.js";
import { ProgrammeRepository } from "./infrastructure/programme.repository.js";

@Module({
  imports: [ProviderModule],
  controllers: [ProgrammeController],
  providers: [ProgrammeRepository, ProgrammeService, ProgrammeFacade],
  exports: [ProgrammeFacade]
})
export class ProgrammeModule {}
