"use client";

import { useCallback, useEffect, useState } from "react";
import { StatusChip } from "@/components/status-chip";
import { DataSourceBar, type ApiDataMode } from "@/components/ui/data-source-banner";
import { ModalDrawer } from "@/components/ui/modal-drawer";
import { WorkspaceShell } from "@/components/workspace-shell";
import { apiGet, apiPost, createIdempotencyKey, formatApiError } from "@/lib/api-client";
import { STUDENT_NAV, SYN_SLOTS } from "@/lib/synthetic-fixtures";

interface SlotItem {
  readonly id: string;
  readonly date: string;
  readonly window: string;
  readonly lab: string;
  readonly seatsLeft: number;
}

interface RawSlot {
  readonly id?: string;
  readonly startsAtUtc?: string;
  readonly endsAtUtc?: string;
  readonly labName?: string;
  readonly remainingCapacity?: number;
  readonly capacity?: number;
  readonly bookedCount?: number;
}

export default function StudentAppointmentsPage() {
  const [slots, setSlots] = useState<readonly SlotItem[]>(SYN_SLOTS);
  const [mode, setMode] = useState<ApiDataMode>("loading");
  const [error, setError] = useState<{ message: string; correlationId?: string } | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [bookedId, setBookedId] = useState<string | null>(null);
  const [appointmentId, setAppointmentId] = useState<string | null>(null);
  const [rescheduleSlotId, setRescheduleSlotId] = useState("");
  const [feedback, setFeedback] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const loadSlots = useCallback(async () => {
    setMode("loading");
    setError(null);
    try {
      const payload = await apiGet<RawSlot[] | { items?: RawSlot[] }>("/api/v1/scheduling/slots");
      const list = Array.isArray(payload) ? payload : (payload.items ?? []);
      if (list.length > 0) {
        setSlots(
          list.map((s, i) => ({
            id: s.id ?? `slot-live-${i}`,
            date: s.startsAtUtc ? new Date(s.startsAtUtc).toDateString() : "Scheduled Window",
            window: s.startsAtUtc && s.endsAtUtc
              ? `${new Date(s.startsAtUtc).toISOString().slice(11, 16)}–${new Date(s.endsAtUtc).toISOString().slice(11, 16)} UTC`
              : "See pass",
            lab: s.labName ?? "Verified Partner Collection Centre",
            seatsLeft:
              s.remainingCapacity ??
              Math.max(0, (s.capacity ?? 0) - (s.bookedCount ?? 0))
          }))
        );
      } else {
        setSlots([]);
      }
      setMode("live");
    } catch (err) {
      setError(formatApiError(err));
      setSlots(SYN_SLOTS);
      setMode("preview");
    }
  }, []);

  useEffect(() => {
    void loadSlots();
  }, [loadSlots]);

  const activeSlot = slots.find((s) => s.id === (bookedId ?? selectedId));

  async function confirmBooking() {
    if (!selectedId) return;
    setBusy(true);
    setError(null);
    setFeedback(null);
    try {
      if (mode === "live") {
        const res = await apiPost<{ id?: string }>(
          "/api/v1/student/appointments",
          { slotId: selectedId },
          { idempotencyKey: createIdempotencyKey() }
        );
        setAppointmentId(res?.id ?? null);
        setFeedback("Appointment booked atomically via server-side FOR UPDATE lock.");
      } else {
        setAppointmentId("SYN-PASS-2026-001");
        setFeedback("Synthetic appointment preview reserved locally.");
      }
      setBookedId(selectedId);
      setSelectedId(null);
    } catch (err) {
      setError(formatApiError(err));
    } finally {
      setBusy(false);
    }
  }

  async function handleReschedule() {
    if (!appointmentId || !rescheduleSlotId.trim()) return;
    setBusy(true);
    setError(null);
    try {
      await apiPost(
        `/api/v1/appointments/${encodeURIComponent(appointmentId)}/reschedule`,
        { newSlotId: rescheduleSlotId.trim() },
        { idempotencyKey: createIdempotencyKey() }
      );
      setBookedId(rescheduleSlotId.trim());
      setFeedback("Appointment rescheduled atomically.");
    } catch (err) {
      setError(formatApiError(err));
    } finally {
      setBusy(false);
    }
  }

  async function handleCancel() {
    if (!appointmentId) return;
    setBusy(true);
    setError(null);
    try {
      await apiPost(`/api/v1/appointments/${encodeURIComponent(appointmentId)}/cancel`, {
        reason: "Student requested cancellation"
      });
      setBookedId(null);
      setAppointmentId(null);
      setFeedback("Appointment cancelled and slot capacity released.");
    } catch (err) {
      setError(formatApiError(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <WorkspaceShell
      workspaceTitle="Student Portal"
      workspaceBadge="Appointments"
      description="Select an available partner laboratory collection window. Concurrency locking, idempotent booking, and atomic rescheduling execute server-side."
      mobileBottomNav
      navItems={STUDENT_NAV}
    >
      <DataSourceBar
        mode={mode}
        errorMessage={error?.message}
        correlationId={error?.correlationId}
        onRetry={() => void loadSlots()}
      />

      {feedback ? (
        <p role="status" className="rounded-lg border border-[#A7F3D0] bg-[#ECFDF5] p-3 text-sm text-[#166534]">
          {feedback}
        </p>
      ) : null}

      {bookedId && activeSlot ? (
        <section className="space-y-3 rounded-xl border border-[#A7F3D0] bg-[#ECFDF5] p-5 text-sm text-[#166534]">
          <h2 className="text-base font-semibold">Appointment Pass Reserved</h2>
          <p>
            {activeSlot.date} · {activeSlot.window} · {activeSlot.lab}
          </p>
          <p className="font-mono text-xs">Pass Reference: {appointmentId ?? "SYN-PASS-2026-001"}</p>
          {mode === "live" && appointmentId ? (
            <div className="flex flex-wrap gap-2 pt-2">
              <input
                type="text"
                value={rescheduleSlotId}
                onChange={(e) => setRescheduleSlotId(e.target.value)}
                placeholder="New slot ID"
                className="min-h-[40px] rounded-lg border border-[#166534] bg-white px-3 text-xs text-[#333333]"
              />
              <button
                type="button"
                disabled={busy || !rescheduleSlotId.trim()}
                onClick={() => void handleReschedule()}
                className="min-h-[40px] rounded-lg border border-[#166534] bg-white px-3 text-xs font-semibold text-[#166534]"
              >
                Reschedule
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleCancel()}
                className="min-h-[40px] rounded-lg border border-[#991B1B] bg-white px-3 text-xs font-semibold text-[#991B1B]"
              >
                Cancel Booking
              </button>
            </div>
          ) : null}
        </section>
      ) : null}

      <section aria-label="Available slots" className="grid gap-4 md:grid-cols-3">
        {slots.map((slot) => (
          <article key={slot.id} className="rounded-xl border border-[#DCE2EC] bg-white p-4 shadow-xs">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-[#272968]">{slot.date}</h2>
              <StatusChip
                label={`${slot.seatsLeft} left`}
                tone={slot.seatsLeft <= 1 ? "warning" : "teal"}
              />
            </div>
            <p className="mt-1 font-mono text-xs text-[#5E5399]">{slot.window}</p>
            <p className="mt-2 text-xs leading-5 text-[#333333]">{slot.lab}</p>
            <button
              type="button"
              onClick={() => setSelectedId(slot.id)}
              className="mt-4 min-h-[44px] w-full rounded-lg border border-[#3B3E95] px-4 py-2 text-sm font-semibold text-[#3B3E95] hover:bg-[#F1EFFA] focus:outline-none focus:ring-2 focus:ring-[#3B3E95]"
            >
              Select Slot
            </button>
          </article>
        ))}
      </section>

      <ModalDrawer
        open={Boolean(selectedId)}
        title="Confirm Appointment"
        variant="modal"
        onClose={() => setSelectedId(null)}
      >
        {activeSlot ? (
          <div className="space-y-4 text-sm">
            <p><strong>Date:</strong> {activeSlot.date}</p>
            <p><strong>Window:</strong> {activeSlot.window}</p>
            <p><strong>Location:</strong> {activeSlot.lab}</p>
            <p className="rounded-lg bg-[#F4F7FB] p-3 text-xs text-[#5E5399]">
              Bring your institutional ID on arrival. Bookings send an Idempotency-Key and enforce
              server-side capacity locking.
            </p>
            <button
              type="button"
              disabled={busy}
              onClick={() => void confirmBooking()}
              className="min-h-[48px] w-full rounded-lg bg-[#3B3E95] px-4 py-2 font-semibold text-white hover:bg-[#272968] disabled:opacity-60"
            >
              {busy ? "Booking..." : "Confirm Reservation"}
            </button>
          </div>
        ) : null}
      </ModalDrawer>
    </WorkspaceShell>
  );
}
