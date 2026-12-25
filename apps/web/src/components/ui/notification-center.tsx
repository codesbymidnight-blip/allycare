"use client";

import { useCallback, useEffect, useState } from "react";
import { apiGet, apiPatch, apiPut, formatApiError } from "@/lib/api-client";
import { StatusChip } from "../status-chip";
import { ModalDrawer } from "./modal-drawer";
import { ErrorBanner } from "./states";

interface NotificationRow {
  readonly id: string;
  readonly category: string;
  readonly subject: string;
  readonly body: string;
  readonly timeLabel: string;
  readonly read: boolean;
}

interface RawNotification {
  readonly id?: string;
  readonly category?: string;
  readonly channel?: string;
  readonly subject?: string;
  readonly templateCode?: string;
  readonly body?: string;
  readonly readAtUtc?: string | null;
  readonly read?: boolean;
  readonly createdAtUtc?: string;
}

const INITIAL_NOTIFICATIONS: readonly NotificationRow[] = [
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

function mapRawNotification(row: RawNotification, idx: number): NotificationRow {
  return {
    id: row.id ?? `live-${idx}`,
    category: row.category ?? row.channel ?? "Update",
    subject: row.subject ?? row.templateCode ?? "AP Care Notification",
    body:
      row.body ??
      "Sign in to view details. Clinical outcomes and auth tokens are never sent in alerts.",
    timeLabel: row.createdAtUtc
      ? new Date(row.createdAtUtc).toLocaleString()
      : "Live API record",
    read: Boolean(row.read ?? row.readAtUtc)
  };
}

export function NotificationCenter() {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<NotificationRow[]>([...INITIAL_NOTIFICATIONS]);
  const [liveConnected, setLiveConnected] = useState(false);
  const [emailOn, setEmailOn] = useState(true);
  const [smsOn, setSmsOn] = useState(true);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<{ message: string; correlationId?: string } | null>(null);

  const loadNotifications = useCallback(async () => {
    try {
      const payload = await apiGet<RawNotification[] | { items?: RawNotification[] }>(
        "/api/v1/notifications"
      );
      const list = Array.isArray(payload) ? payload : (payload.items ?? []);
      if (list.length > 0) {
        setItems(list.map(mapRawNotification));
      } else {
        setItems([]);
      }
      setLiveConnected(true);
      setError(null);
    } catch {
      // Unauthenticated or offline preview: preserve synthetic preview items calmly
      setLiveConnected(false);
    }
  }, []);

  useEffect(() => {
    if (open) {
      void loadNotifications();
    }
  }, [open, loadNotifications]);

  const unreadCount = items.filter((i) => !i.read).length;

  async function markRead(id: string) {
    setItems((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
    if (!liveConnected) return;
    try {
      await apiPatch(`/api/v1/notifications/${encodeURIComponent(id)}/read`, {});
      setNotice("Notification marked as read.");
      setError(null);
    } catch (err) {
      const formatted = formatApiError(err);
      setError({ message: formatted.message, correlationId: formatted.correlationId });
    }
  }

  async function updatePrefs(nextEmail: boolean, nextSms: boolean) {
    setEmailOn(nextEmail);
    setSmsOn(nextSms);
    if (!liveConnected) return;
    try {
      await apiPut("/api/v1/notifications/preferences", {
        emailEnabled: nextEmail,
        smsEnabled: nextSms
      });
      setNotice("Channel preferences saved (security and legal notices stay ON).");
      setError(null);
    } catch (err) {
      const formatted = formatApiError(err);
      setError({ message: formatted.message, correlationId: formatted.correlationId });
    }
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
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#99DADF] bg-[#E6F6F7] p-3 text-xs text-[#1D6F77]">
            <span>
              Zero clinical outcomes, analyte names, or auth tokens ever appear in SMS/email alerts.
            </span>
            <StatusChip label={liveConnected ? "Live API" : "Preview"} tone={liveConnected ? "success" : "purple"} />
          </div>

          {error ? (
            <ErrorBanner
              message={error.message}
              correlationId={error.correlationId}
              onRetry={() => void loadNotifications()}
            />
          ) : null}

          {notice ? (
            <p role="status" className="rounded-lg border border-[#A7F3D0] bg-[#ECFDF5] px-3 py-2 text-xs text-[#166534]">
              {notice}
            </p>
          ) : null}

          {items.length === 0 ? (
            <p className="rounded-xl border border-dashed border-[#CBD5E1] bg-white p-4 text-center text-xs text-[#5E5399]">
              No notifications yet for this account.
            </p>
          ) : (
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
                      onClick={() => void markRead(n.id)}
                      className="mt-2 min-h-[36px] text-xs font-semibold text-[#1D6F77] underline focus:outline-none focus:ring-2 focus:ring-[#3B3E95]"
                    >
                      Mark as read
                    </button>
                  ) : null}
                </li>
              ))}
            </ul>
          )}

          <section className="space-y-2 border-t border-[#DCE2EC] pt-4">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-[#5E5399]">
              Channel Preferences {liveConnected ? "(Synced)" : "(Synthetic Preview)"}
            </h3>
            <label className="flex min-h-[44px] items-center justify-between gap-3 rounded-lg border border-[#DCE2EC] px-3 text-sm">
              <span>Optional email reminders</span>
              <input
                type="checkbox"
                checked={emailOn}
                onChange={(e) => void updatePrefs(e.target.checked, smsOn)}
                className="h-5 w-5 accent-[#3B3E95]"
              />
            </label>
            <label className="flex min-h-[44px] items-center justify-between gap-3 rounded-lg border border-[#DCE2EC] px-3 text-sm">
              <span>Optional SMS reminders</span>
              <input
                type="checkbox"
                checked={smsOn}
                onChange={(e) => void updatePrefs(emailOn, e.target.checked)}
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
