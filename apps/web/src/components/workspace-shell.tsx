"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { apiGet, apiPost, WORKSPACE_HOME_BY_ROLE } from "@/lib/api-client";
import { StatusChip } from "./status-chip";
import { ModalDrawer } from "./ui/modal-drawer";
import { NotificationCenter } from "./ui/notification-center";

export interface WorkspaceNavItem {
  readonly label: string;
  readonly href: string;
}

interface SessionMembership {
  readonly id: string;
  readonly roleCode: string;
  readonly tenantId?: string | null;
}

interface MePayload {
  readonly email?: string;
  readonly activeRole?: string;
  readonly activeMembershipId?: string;
  readonly memberships?: readonly SessionMembership[];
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
  const pathname = usePathname();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [session, setSession] = useState<MePayload | null>(null);
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    let active = true;
    apiGet<MePayload>("/api/v1/auth/me")
      .then((me) => {
        if (active) setSession(me);
      })
      .catch(() => {
        if (active) setSession(null);
      });
    return () => {
      active = false;
    };
  }, [pathname]);

  function isActive(href: string): boolean {
    const clean = href.split("#")[0] ?? href;
    return pathname === clean;
  }

  async function handleLogout() {
    setSigningOut(true);
    try {
      await apiPost("/api/v1/auth/logout", {});
    } catch {
      // Clear navigation even if session was already expired
    } finally {
      setSession(null);
      setSigningOut(false);
      router.push("/auth/sign-in");
    }
  }

  async function handleContextSwitch(membershipId: string) {
    if (!membershipId || membershipId === session?.activeMembershipId) return;
    try {
      const res = await apiPost<{ activeRole?: string }>("/api/v1/auth/context-switch", {
        membershipId
      });
      const target = WORKSPACE_HOME_BY_ROLE[res.activeRole ?? ""] ?? "/";
      router.push(target);
      router.refresh();
    } catch {
      // Server enforces RBAC/membership check; stay on current page
    }
  }

  return (
    <div
      className={`min-h-screen bg-[#F4F7FB] text-[#333333] ${
        mobileBottomNav ? "pb-20 sm:pb-8" : "pb-8"
      }`}
    >
      <header className="border-b border-[#DCE2EC] bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-label="Open workspace menu"
              className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-[#DCE2EC] text-sm font-bold text-[#272968] hover:bg-[#F4F7FB] sm:hidden"
            >
              ☰
            </button>
            <Link
              href="/"
              className="text-lg font-bold tracking-tight text-[#3B3E95] focus:outline-none focus:ring-2 focus:ring-[#3B3E95] focus:ring-offset-2"
            >
              AP Care
            </Link>
            <span className="text-[#CBD5E1]" aria-hidden="true">
              /
            </span>
            <h1 className="text-sm font-semibold text-[#272968] sm:text-base">{workspaceTitle}</h1>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="hidden md:inline-flex">
              <StatusChip label={workspaceBadge} tone="teal" />
            </span>
            {session?.activeRole ? (
              <span className="hidden lg:inline-flex">
                <StatusChip label={session.activeRole} tone="purple" />
              </span>
            ) : null}
            {session?.memberships && session.memberships.length > 1 ? (
              <label className="hidden sm:inline-flex">
                <span className="sr-only">Switch active workspace membership</span>
                <select
                  value={session.activeMembershipId ?? ""}
                  onChange={(e) => void handleContextSwitch(e.target.value)}
                  className="min-h-[40px] rounded-lg border border-[#DCE2EC] bg-white px-2 text-xs font-medium text-[#272968]"
                >
                  {session.memberships.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.roleCode}
                    </option>
                  ))}
                </select>
              </label>
            ) : null}
            <NotificationCenter />
            {session ? (
              <button
                type="button"
                disabled={signingOut}
                onClick={() => void handleLogout()}
                className="inline-flex min-h-[40px] items-center rounded-lg border border-[#3B3E95] px-3 py-1.5 text-xs font-semibold text-[#3B3E95] hover:bg-[#F1EFFA] focus:outline-none focus:ring-2 focus:ring-[#3B3E95] disabled:opacity-60"
              >
                {signingOut ? "Signing out..." : "Sign Out"}
              </button>
            ) : (
              <Link
                href="/auth/sign-in"
                className="inline-flex min-h-[40px] items-center rounded-lg border border-[#3B3E95] px-3 py-1.5 text-xs font-semibold text-[#3B3E95] hover:bg-[#F1EFFA] focus:outline-none focus:ring-2 focus:ring-[#3B3E95]"
              >
                Switch Account
              </Link>
            )}
          </div>
        </div>
        <nav
          aria-label={`${workspaceTitle} navigation`}
          className="mx-auto hidden max-w-6xl flex-wrap gap-2 px-4 pb-3 sm:flex"
        >
          {navItems.map((item) => {
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`rounded-md px-3 py-1.5 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#3B3E95] ${
                  active
                    ? "bg-[#3B3E95] text-white"
                    : "text-[#5E5399] hover:bg-[#F1EFFA] hover:text-[#272968]"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
      </header>

      <ModalDrawer open={menuOpen} title={workspaceTitle} onClose={() => setMenuOpen(false)}>
        <nav aria-label={`${workspaceTitle} mobile menu`} className="flex flex-col gap-2">
          {navItems.map((item) => {
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMenuOpen(false)}
                aria-current={active ? "page" : undefined}
                className={`flex min-h-[48px] items-center rounded-lg px-4 text-sm font-semibold ${
                  active
                    ? "bg-[#3B3E95] text-white"
                    : "border border-[#DCE2EC] text-[#272968] hover:bg-[#F1EFFA]"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
      </ModalDrawer>

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6">
        <p className="max-w-3xl text-sm leading-6 text-[#333333]">{description}</p>
        {children}
      </main>

      {mobileBottomNav ? (
        <nav
          aria-label="Mobile student navigation"
          className="fixed right-0 bottom-0 left-0 z-40 border-t border-[#DCE2EC] bg-white sm:hidden"
        >
          <ul className="grid grid-cols-4 divide-x divide-[#DCE2EC] text-center text-xs font-semibold">
            {navItems.slice(0, 4).map((item) => {
              const active = isActive(item.href);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={`flex min-h-[48px] items-center justify-center px-1 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-[#3B3E95] ${
                      active ? "bg-[#F1EFFA] text-[#3B3E95]" : "text-[#1D6F77]"
                    }`}
                  >
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      ) : null}
    </div>
  );
}
