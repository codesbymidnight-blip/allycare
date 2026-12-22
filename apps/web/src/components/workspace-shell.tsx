import Link from "next/link";
import type { ReactNode } from "react";
import { StatusChip } from "./status-chip";

export interface WorkspaceNavItem {
  readonly label: string;
  readonly href: string;
}

export function WorkspaceShell({
  workspaceTitle,
  workspaceBadge,
  description,
  navItems,
  mobileBottomNav = false,
  children
}: {
  readonly workspaceTitle: string;
  readonly workspaceBadge: string;
  readonly description: string;
  readonly navItems: readonly WorkspaceNavItem[];
  readonly mobileBottomNav?: boolean;
  readonly children: ReactNode;
}) {
  return (
    <div className={`min-h-screen bg-[#F4F7FB] text-[#333333] ${mobileBottomNav ? "pb-20 sm:pb-8" : "pb-8"}`}>
      <header className="border-b border-[#DCE2EC] bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-4">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="text-lg font-bold tracking-tight text-[#3B3E95] focus:outline-none focus:ring-2 focus:ring-[#3B3E95] focus:ring-offset-2"
            >
              AP Care
            </Link>
            <span className="text-[#CBD5E1]" aria-hidden="true">
              /
            </span>
            <h1 className="text-base font-semibold text-[#272968]">{workspaceTitle}</h1>
          </div>
          <div className="flex items-center gap-3">
            <StatusChip label={workspaceBadge} tone="teal" />
            <Link
              href="/auth/sign-in"
              className="rounded-lg border border-[#3B3E95] px-3 py-1.5 text-xs font-semibold text-[#3B3E95] hover:bg-[#F1EFFA] focus:outline-none focus:ring-2 focus:ring-[#3B3E95]"
            >
              Switch Account
            </Link>
          </div>
        </div>
        <nav
          aria-label={`${workspaceTitle} navigation`}
          className="mx-auto hidden max-w-6xl gap-4 px-4 pb-3 sm:flex"
        >
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="rounded-md px-2.5 py-1 text-sm font-medium text-[#5E5399] hover:bg-[#F1EFFA] hover:text-[#272968] focus:outline-none focus:ring-2 focus:ring-[#3B3E95]"
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6">
        <p className="max-w-3xl text-sm leading-6 text-[#333333]">{description}</p>
        {children}
      </main>

      {mobileBottomNav ? (
        <nav
          aria-label="Mobile student navigation"
          className="fixed right-0 bottom-0 left-0 z-40 border-t border-[#DCE2EC] bg-white sm:hidden"
        >
          <ul className="grid grid-cols-3 divide-x divide-[#DCE2EC] text-center text-xs font-semibold">
            {navItems.slice(0, 3).map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className="block py-3 text-[#1D6F77] focus:bg-[#E6F6F7] focus:outline-none"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      ) : null}
    </div>
  );
}
