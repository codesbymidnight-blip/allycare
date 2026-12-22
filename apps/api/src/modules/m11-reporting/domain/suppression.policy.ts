/**
 * M11 — Pure Small-Group Suppression & Export Watermark Policy (FR-047, FR-051).
 * ZERO framework, DB, HTTP, or Redis imports (ARC-005).
 */

export interface SuppressionInputCell {
  readonly key: string;
  readonly label: string;
  readonly count: number;
}

export interface SuppressedCell {
  readonly key: string;
  readonly label: string;
  readonly displayCount: number | null;
  readonly suppressed: boolean;
  readonly suppressionReason: "none" | "primary" | "complementary";
}

export interface SuppressionResult {
  readonly floorK: number;
  readonly total: number;
  readonly totalSuppressed: boolean;
  readonly cells: readonly SuppressedCell[];
}

export const MIN_SUPPRESSION_FLOOR_K = 5;

/**
 * Applies primary + complementary small-group suppression:
 *  1. Rejects floor k < 5.
 *  2. Primary: masks any cell where 0 < count < k.
 *  3. Complementary: if EXACTLY ONE cell was primarily suppressed and >= 2 non-zero
 *     cells exist, also masks the next smallest non-zero cell so subtraction from
 *     the total cannot mathematically reconstruct the masked count.
 */
export function applySmallGroupSuppression(
  inputCells: readonly SuppressionInputCell[],
  floorK: number
): SuppressionResult {
  if (!Number.isInteger(floorK) || floorK < MIN_SUPPRESSION_FLOOR_K) {
    throw new Error(`ERR_SUPPRESSION_FLOOR_INVALID: suppression floor k must be an integer >= ${MIN_SUPPRESSION_FLOOR_K}`);
  }

  const total = inputCells.reduce((acc, c) => acc + c.count, 0);
  const reasons = new Map<string, "none" | "primary" | "complementary">();

  let primaryCount = 0;
  for (const cell of inputCells) {
    if (cell.count > 0 && cell.count < floorK) {
      reasons.set(cell.key, "primary");
      primaryCount += 1;
    } else {
      reasons.set(cell.key, "none");
    }
  }

  if (primaryCount === 1) {
    const candidates = inputCells
      .filter((c) => c.count > 0 && reasons.get(c.key) === "none")
      .sort((a, b) => a.count - b.count);
    const companion = candidates[0];
    if (companion) {
      reasons.set(companion.key, "complementary");
    }
  }

  const cells: SuppressedCell[] = inputCells.map((cell) => {
    const reason = reasons.get(cell.key) ?? "none";
    const suppressed = reason !== "none";
    return {
      key: cell.key,
      label: cell.label,
      displayCount: suppressed ? null : cell.count,
      suppressed,
      suppressionReason: reason
    };
  });

  // If the overall non-zero total itself falls below k, suppress the total too.
  const totalSuppressed = total > 0 && total < floorK;

  return {
    floorK,
    total: totalSuppressed ? -1 : total,
    totalSuppressed,
    cells
  };
}

export function buildExportWatermark(appEnv: string): string {
  if (appEnv === "production") {
    return "AP CARE CONFIDENTIAL EXPORT — AUTHORISED USE ONLY";
  }
  return "SYNTHETIC DEMO DATA — NOT FOR CLINICAL OR REGULATORY USE";
}

/**
 * Prevents CSV formula injection when opening exports in Excel/LibreOffice.
 */
export function escapeCsvCell(value: string | number | null): string {
  if (value === null) return "SUPPRESSED";
  const raw = String(value);
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}
