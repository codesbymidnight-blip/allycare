import { Body, Controller, Get, Headers, Inject, Param, Post, Query, UseGuards } from "@nestjs/common";
import { ApiOperation, ApiProperty, ApiTags } from "@nestjs/swagger";
import { CurrentActor } from "../../../shared/security/actor.decorator.js";
import { AuthGuard } from "../../../shared/security/auth.guard.js";
import { CsrfGuard } from "../../../shared/security/csrf.guard.js";
import type { SessionActor } from "../../../shared/security/policy.engine.js";
import { SchedulingService } from "../application/scheduling.service.js";

class CreateSlotTemplateDto {
  @ApiProperty() programmeVersionId!: string;
  @ApiProperty() partnerLabId!: string;
  @ApiProperty() labLocationId!: string;
  @ApiProperty({ example: [1, 2, 3, 4, 5] }) dayOfWeekMask!: number[];
  @ApiProperty({ example: 480 }) startMinuteWat!: number;
  @ApiProperty({ example: 960 }) endMinuteWat!: number;
  @ApiProperty({ example: 30 }) slotDurationMinutes!: number;
  @ApiProperty({ example: 5 }) capacityPerSlot!: number;
  @ApiProperty({ required: false, example: [] }) blackoutDates?: string[];
}
class GenerateSlotsDto {
  @ApiProperty() templateId!: string;
  @ApiProperty({ example: "2027-01-11" }) fromDateIso!: string;
  @ApiProperty({ example: "2027-01-15" }) toDateIso!: string;
}
class BookAppointmentDto { @ApiProperty() slotId!: string; }
class RescheduleDto { @ApiProperty() newSlotId!: string; }
class AttendanceDto { @ApiProperty({ enum: ["attended", "no_show"] }) outcome!: string; }

@ApiTags("scheduling")
@Controller("api/v1")
@UseGuards(AuthGuard, CsrfGuard)
export class SchedulingController {
  constructor(@Inject(SchedulingService) private readonly service: SchedulingService) {}

  @Post("lab/slot-templates")
  @ApiOperation({ summary: "Create appointment slot template for assigned lab location" })
  async createTemplate(@CurrentActor() actor: SessionActor, @Body() body: CreateSlotTemplateDto) {
    return this.service.createTemplate(actor, body);
  }

  @Post("lab/slots/generate")
  @ApiOperation({ summary: "Deterministically materialise WAT slots to UTC from template" })
  async generateSlots(@CurrentActor() actor: SessionActor, @Body() body: GenerateSlotsDto) {
    return this.service.generateSlots(actor, body);
  }

  @Get("scheduling/slots")
  @ApiOperation({ summary: "List open appointment slots in active tenant" })
  async listOpenSlots(
    @CurrentActor() actor: SessionActor,
    @Query("labLocationId") labLocationId?: string,
    @Query("fromUtc") fromUtc?: string,
    @Query("toUtc") toUtc?: string
  ) {
    return this.service.listOpenSlots(actor, { labLocationId, fromUtc, toUtc });
  }

  @Post("student/appointments")
  @ApiOperation({ summary: "Concurrency-safe FOR UPDATE appointment booking (FR-025, NFR-010)" })
  async book(
    @CurrentActor() actor: SessionActor,
    @Body() body: BookAppointmentDto,
    @Headers("idempotency-key") idempotencyKey?: string
  ) {
    return this.service.bookAppointment(actor, body, idempotencyKey);
  }

  @Post("appointments/:id/reschedule")
  @ApiOperation({ summary: "Deadlock-free atomic reschedule swapping slot capacities (FR-026)" })
  async reschedule(@CurrentActor() actor: SessionActor, @Param("id") id: string, @Body() body: RescheduleDto) {
    return this.service.reschedule(actor, id, body);
  }

  @Post("appointments/:id/cancel")
  @ApiOperation({ summary: "Cancel booked appointment and free slot capacity atomically" })
  async cancel(@CurrentActor() actor: SessionActor, @Param("id") id: string) {
    return this.service.cancel(actor, id);
  }

  @Post("lab/appointments/:id/attendance")
  @ApiOperation({ summary: "Mark attended or no_show for assigned lab appointment (FR-027)" })
  async markAttendance(@CurrentActor() actor: SessionActor, @Param("id") id: string, @Body() body: AttendanceDto) {
    return this.service.markAttendance(actor, id, body);
  }
}
