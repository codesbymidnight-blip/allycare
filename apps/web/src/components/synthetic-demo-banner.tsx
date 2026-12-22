import { isNonProductionEnvironment } from "@ap-care/shared";

/**
 * Persistent non-production environment banner (NFR-022, TC-DOM-15).
 * Always visible across all 5 workspaces whenever APP_ENV !== 'production'.
 */
export function SyntheticDemoBanner() {
  const appEnv = process.env.NEXT_PUBLIC_APP_ENV ?? "development";
  if (!isNonProductionEnvironment(appEnv)) {
    return null;
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="w-full px-4 py-2 text-center text-sm font-semibold tracking-wide"
      style={{ backgroundColor: "var(--synthetic-bg)", color: "var(--synthetic-text)" }}
    >
      SYNTHETIC DEMO DATA — NOT FOR CLINICAL USE ({appEnv.toUpperCase()})
    </div>
  );
}
