/**
 * Pure domain rules for M06 Scheduling (FR-024–FR-027, NFR-010, NFR-021).
 * Converts Africa/Lagos (WAT, UTC+1, no DST) slot templates deterministically to UTC.
 */
const WAT_OFFSET_MS = 60 * 60_000;

export interface GeneratedSlotWindow {
  readonly slotStartUtc: Date;
  readonly slotEndUtc: Date;
}

export function generateSlotWindowsWat(params: {
  readonly fromDateIso: string; // YYYY-MM-DD
  readonly toDateIso: string;   // YYYY-MM-DD (inclusive)
  readonly dayOfWeekMask: readonly number[]; // 0=Sun .. 6=Sat
  readonly startMinuteWat: number;
  readonly endMinuteWat: number;
  readonly slotDurationMinutes: number;
  readonly blackoutDates: readonly string[];
}): readonly GeneratedSlotWindow[] {
  const start = new Date(`${params.fromDateIso}T00:00:00Z`);
  const end = new Date(`${params.toDateIso}T00:00:00Z`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end < start) {
    return [];
  }

  const daySet = new Set(params.dayOfWeekMask);
  const blackoutSet = new Set(params.blackoutDates);
  const windows: GeneratedSlotWindow[] = [];

  for (let d = new Date(start.getTime()); d <= end; d = new Date(d.getTime() + 86_400_000)) {
    const dateKey = d.toISOString().slice(0, 10);
    if (blackoutSet.has(dateKey)) continue;
    if (!daySet.has(d.getUTCDay())) continue;

    for (
      let minute = params.startMinuteWat;
      minute + params.slotDurationMinutes <= params.endMinuteWat;
      minute += params.slotDurationMinutes
    ) {
      const slotStartUtcMs = d.getTime() + minute * 60_000 - WAT_OFFSET_MS;
      const slotEndUtcMs = slotStartUtcMs + params.slotDurationMinutes * 60_000;
      windows.push({
        slotStartUtc: new Date(slotStartUtcMs),
        slotEndUtc: new Date(slotEndUtcMs)
      });
    }
  }
  return windows;
}

export function isWithinRescheduleCutoff(
  scheduledStartUtc: Date,
  cutoffHours: number,
  nowMs: number = Date.now()
): boolean {
  return scheduledStartUtc.getTime() - nowMs < cutoffHours * 3_600_000;
}
