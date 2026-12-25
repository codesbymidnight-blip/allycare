"use client";

import { useState } from "react";
import { StatusChip } from "@/components/status-chip";
import { ModalDrawer } from "@/components/ui/modal-drawer";
import { WorkspaceShell } from "@/components/workspace-shell";
import { STUDENT_NAV, SYN_SLOTS } from "@/lib/synthetic-fixtures";

export default function StudentAppointmentsPage() {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [bookedId, setBookedId] = useState<string | null>(null);
  const activeSlot = SYN_SLOTS.find((s) => s.id === (bookedId ?? selectedId));

  return (
    <WorkspaceShell
      workspaceTitle="Student Portal"
      workspaceBadge="Appointments"
      description="Select an available partner laboratory collection window. Live concurrency locking and atomic rescheduling execute server-side once integrated in Phase 9."
      mobileBottomNav
      navItems={STUDENT_NAV}
    >
      {bookedId && activeSlot ? (
        <section className="rounded-xl border border-[#A7F3D0] bg-[#ECFDF5] p-5 text-sm text-[#166534]">
          <h2 className="text-base font-semibold">Synthetic Appointment Pass Reserved</h2>
          <p className="mt-1">
            {activeSlot.date} · {activeSlot.window} · {activeSlot.lab}
          </p>
          <p className="mt-1 font-mono text-xs">Pass Reference: SYN-PASS-2026-001</p>
        </section>
      ) : null}

      <section aria-label="Available synthetic slots" className="grid gap-4 md:grid-cols-3">
        {SYN_SLOTS.map((slot) => (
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
        title="Confirm Synthetic Appointment"
        variant="modal"
        onClose={() => setSelectedId(null)}
      >
        {activeSlot ? (
          <div className="space-y-4 text-sm">
            <p>
              <strong>Date:</strong> {activeSlot.date}
            </p>
            <p>
              <strong>Window:</strong> {activeSlot.window}
            </p>
            <p>
              <strong>Location:</strong> {activeSlot.lab}
            </p>
            <p className="rounded-lg bg-[#F4F7FB] p-3 text-xs text-[#5E5399]">
              Bring your institutional ID on arrival. This preview does not create a real lab
              booking.
            </p>
            <button
              type="button"
              onClick={() => {
                setBookedId(activeSlot.id);
                setSelectedId(null);
              }}
              className="min-h-[48px] w-full rounded-lg bg-[#3B3E95] px-4 py-2 font-semibold text-white hover:bg-[#272968]"
            >
              Confirm Preview Reservation
            </button>
          </div>
        ) : null}
      </ModalDrawer>
    </WorkspaceShell>
  );
}
