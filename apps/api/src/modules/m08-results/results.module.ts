import { Module } from "@nestjs/common";
import { ProgrammeModule } from "../m03-programme/programme.module.js";
import { ProviderModule } from "../m05-provider/provider.module.js";
import { ScreeningModule } from "../m07-screening/screening.module.js";
import { ResultsController } from "./api/results.controller.js";
import { ResultsService } from "./application/results.service.js";
import { ResultsRepository } from "./infrastructure/results.repository.js";

@Module({
  imports: [ProgrammeModule, ProviderModule, ScreeningModule],
  controllers: [ResultsController],
  providers: [ResultsRepository, ResultsService]
})
export class ResultsModule {}
