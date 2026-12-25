"use client";

import { useState } from "react";
import { StatusChip } from "../status-chip";
import { ModalDrawer } from "./modal-drawer";

interface DemoNotification {
  readonly id: string;
  readonly category: string;
  readonly subject: string;
  readonly body: string;
  readonly timeLabel: string;
  readonly read: boolean;
}

const INITIAL_NOTIFICATIONS: readonly DemoNotification[] = [
  {
    id: "notif-syn-1",
    category: "Status Update",
    subject: "Your AP Care update is ready",
    body: "Sign in to review your programme timeline. Clinical outcomes are never sent by alert.",
    timeLabel: "Synthetic sample · 10m ago",
    read: false
  },
  {
    id: "notif-syn-2",
    category: "Appointment",
    subject: "Upcoming collection window reminder",
    body: "Check your appointment pass for campus collection instructions.",
    timeLabel: "Synthetic sample · 2h ago",
    read: true
  }
];

export function NotificationCenter() {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<DemoNotification[]>([...INITIAL_NOTIFICATIONS]);
  const [emailOn, setEmailOn] = useState(true);
  const [smsOn, setSmsOn] = useState(true);

  const unreadCount = items.filter((i) => !i.read).length;

  function markRead(id: string) {
    setItems((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={`Notifications (${unreadCount} unread)`}
        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#DCE2EC] bg-white px-3 py-1.5 text-xs font-semibold text-[#1D6F77] hover:bg-[#E6F6F7] focus:outline-none focus:ring-2 focus:ring-[#3B3E95]"
      >
        <span>Alerts</span>
        {unreadCount > 0 ? (
          <span className="rounded-full bg-[#3B3E95] px-1.5 py-0.5 text-[11px] font-bold text-white">
            {unreadCount}
          </span>
        ) : null}
      </button>

      <ModalDrawer open={open} title="Privacy-Safe Notifications" onClose={() => setOpen(false)}>
        <div className="space-y-5">
          <p className="rounded-lg border border-[#99DADF] bg-[#E6F6F7] p-3 text-xs text-[#1D6F77]">
            Zero clinical outcomes, analyte names, or auth tokens ever appear in SMS/email alerts.
          </p>

          <ul className="space-y-3">
            {items.map((n) => (
              <li
                key={n.id}
                className={`rounded-xl border p-3 ${
                  n.read ? "border-[#DCE2EC] bg-white" : "border-[#C9C2E6] bg-[#F1EFFA]"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <StatusChip label={n.category} tone={n.read ? "neutral" : "purple"} />
                  <span className="text-[11px] text-[#5E5399]">{n.timeLabel}</span>
                </div>
                <p className="mt-2 text-sm font-semibold text-[#272968]">{n.subject}</p>
                <p className="mt-1 text-xs leading-5 text-[#333333]">{n.body}</p>
                {!n.read ? (
                  <button
                    type="button"
                    onClick={() => markRead(n.id)}
                    className="mt-2 min-h-[36px] text-xs font-semibold text-[#1D6F77] underline focus:outline-none focus:ring-2 focus:ring-[#3B3E95]"
                  >
                    Mark as read
                  </button>
                ) : null}
              </li>
            ))}
          </ul>

          <section className="space-y-2 border-t border-[#DCE2EC] pt-4">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-[#5E5399]">
              Channel Preferences (Synthetic Preview)
            </h3>
            <label className="flex min-h-[44px] items-center justify-between gap-3 rounded-lg border border-[#DCE2EC] px-3 text-sm">
              <span>Optional email reminders</span>
              <input
                type="checkbox"
                checked={emailOn}
                onChange={(e) => setEmailOn(e.target.checked)}
                className="h-5 w-5 accent-[#3B3E95]"
              />
            </label>
            <label className="flex min-h-[44px] items-center justify-between gap-3 rounded-lg border border-[#DCE2EC] px-3 text-sm">
              <span>Optional SMS reminders</span>
              <input
                type="checkbox"
                checked={smsOn}
                onChange={(e) => setSmsOn(e.target.checked)}
                className="h-5 w-5 accent-[#3B3E95]"
              />
            </label>
            <p className="text-xs text-[#5E5399]">
              Security and legal notices remain permanently enabled for account protection.
            </p>
          </section>
        </div>
      </ModalDrawer>
    </>
  );
}
