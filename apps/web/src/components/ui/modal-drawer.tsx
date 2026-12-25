"use client";

import { useEffect, type ReactNode } from "react";

export function ModalDrawer({
  open,
  title,
  onClose,
  variant = "drawer",
  children
}: {
  readonly open: boolean;
  readonly title: string;
  readonly onClose: () => void;
  readonly variant?: "drawer" | "modal";
  readonly children: ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const titleId = `dialog-title-${title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;

  return (
    <div
      className={`fixed inset-0 z-50 flex bg-[#272968]/40 ${
        variant === "drawer" ? "justify-end" : "items-center justify-center p-4"
      }`}
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onClick={(e) => e.stopPropagation()}
        className={`flex max-h-screen flex-col bg-white shadow-xl ${
          variant === "drawer"
            ? "h-full w-full max-w-md border-l border-[#DCE2EC]"
            : "w-full max-w-lg rounded-xl border border-[#DCE2EC]"
        }`}
      >
        <div className="flex items-center justify-between border-b border-[#DCE2EC] px-4 py-3">
          <h2 id={titleId} className="text-base font-semibold text-[#272968]">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close panel"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-[#DCE2EC] text-sm font-bold text-[#333333] hover:bg-[#F4F7FB] focus:outline-none focus:ring-2 focus:ring-[#3B3E95]"
          >
            ✕
          </button>
        </div>
        <div className="overflow-y-auto p-4">{children}</div>
      </div>
    </div>
  );
}
