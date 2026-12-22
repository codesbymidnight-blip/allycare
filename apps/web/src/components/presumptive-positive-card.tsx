import { StatusChip } from "./status-chip";

/**
 * Calm Lavender/Plum clinical guidance component for preliminary immunoassay outcomes.
 * NEVER renders alarm red or implies definitive diagnosis / disciplinary consequences.
 */
export function PresumptivePositiveCard() {
  return (
    <section
      aria-label="Confirmatory testing guidance"
      className="rounded-xl border border-[#C8B2E6] bg-[#F3EEFA] p-4 text-[#333333]"
    >
      <div className="mb-2 flex flex-wrap items-center gap-2">
        <StatusChip
          label="Presumptive Positive — Confirmatory Testing Required"
          tone="presumptive"
        />
      </div>
      <p className="text-sm leading-6 text-[#333333]">
        A preliminary screen is <strong>not a definitive diagnosis</strong>. An independent
        partner laboratory performs confirmatory testing (GC-MS / LC-MS/MS) before any final
        outcome is validated. AP Care never triggers automatic admission denial, expulsion, or
        disciplinary action.
      </p>
    </section>
  );
}
