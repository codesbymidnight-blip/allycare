/**
 * Exact integer minor-unit money helpers (NGN kobo — ADR-008, Rule 11).
 * Zero floating-point arithmetic is permitted for financial calculations.
 */
export function assertIntegerKobo(amountKobo: bigint): void {
  if (amountKobo < 0n) {
    throw new Error("Money amount in kobo must be non-negative.");
  }
}

export function formatNairaFromKobo(amountKobo: bigint): string {
  const isNegative = amountKobo < 0n;
  const abs = isNegative ? -amountKobo : amountKobo;
  const naira = abs / 100n;
  const kobo = abs % 100n;
  const nairaFormatted = naira.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  const koboFormatted = kobo.toString().padStart(2, "0");
  return `${isNegative ? "-" : ""}₦${nairaFormatted}.${koboFormatted}`;
}
