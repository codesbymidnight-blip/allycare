/**
 * Pure CSV roster parser & formula-injection guard (FR-015, NFR-003).
 * Zero framework/DB/HTTP imports (ARC-005).
 */
export interface ParsedRosterRow {
  readonly institutionalRef: string;
  readonly displayName: string;
  readonly secondaryVerifier: string;
  readonly email: string | null;
  readonly phoneE164: string | null;
}

export interface RosterParseError {
  readonly rowNumber: number;
  readonly field: string;
  readonly message: string;
}

const REQUIRED_HEADERS = ["institutional_ref", "display_name", "secondary_verifier"] as const;
const FORMULA_PREFIX = /^[=+\-@\t\r]/;

export function normalizeNigerianPhone(raw: string | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim().replace(/[\s()-]/g, "");
  if (!trimmed) return null;
  if (/^\+234[0-9]{10}$/.test(trimmed)) return trimmed;
  if (/^234[0-9]{10}$/.test(trimmed)) return `+${trimmed}`;
  if (/^0[789][01][0-9]{8}$/.test(trimmed)) return `+234${trimmed.slice(1)}`;
  return null;
}

function splitCsvLine(line: string): string[] {
  const out: string[] = [];
  let current = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i]!;
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === "," && !inQuotes) {
      out.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  out.push(current.trim());
  return out;
}

export function parseRosterCsv(csvText: string): {
  readonly validRows: readonly ParsedRosterRow[];
  readonly errors: readonly RosterParseError[];
  readonly totalRows: number;
} {
  const lines = csvText
    .replace(/^\uFEFF/, "")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  if (lines.length === 0) {
    return { validRows: [], errors: [{ rowNumber: 0, field: "file", message: "CSV file is empty." }], totalRows: 0 };
  }

  const headers = splitCsvLine(lines[0]!).map((h) => h.toLowerCase());
  const missing = REQUIRED_HEADERS.filter((h) => !headers.includes(h));
  if (missing.length > 0) {
    return {
      validRows: [],
      errors: [{ rowNumber: 1, field: "header", message: `Missing required header(s): ${missing.join(", ")}.` }],
      totalRows: 0
    };
  }

  const idx = (name: string) => headers.indexOf(name);
  const refIdx = idx("institutional_ref");
  const nameIdx = idx("display_name");
  const verIdx = idx("secondary_verifier");
  const emailIdx = idx("email");
  const phoneIdx = idx("phone");

  const seenRefs = new Set<string>();
  const validRows: ParsedRosterRow[] = [];
  const errors: RosterParseError[] = [];

  for (let i = 1; i < lines.length; i++) {
    const rowNum = i + 1;
    const cols = splitCsvLine(lines[i]!);

    // Reject CSV formula injection in ANY cell (OWASP CSV injection defence).
    const dangerousIdx = cols.findIndex((c) => FORMULA_PREFIX.test(c));
    if (dangerousIdx !== -1) {
      errors.push({
        rowNumber: rowNum,
        field: headers[dangerousIdx] ?? `col_${dangerousIdx + 1}`,
        message: "Potential spreadsheet formula injection detected."
      });
      continue;
    }

    const institutionalRef = (cols[refIdx] ?? "").trim();
    const displayName = (cols[nameIdx] ?? "").trim();
    const secondaryVerifier = (cols[verIdx] ?? "").trim();
    const rawEmail = emailIdx >= 0 ? (cols[emailIdx] ?? "").trim().toLowerCase() : "";
    const rawPhone = phoneIdx >= 0 ? (cols[phoneIdx] ?? "").trim() : "";

    if (!institutionalRef || institutionalRef.length > 64) {
      errors.push({ rowNumber: rowNum, field: "institutional_ref", message: "institutional_ref is required (max 64 chars)." });
      continue;
    }
    if (seenRefs.has(institutionalRef.toUpperCase())) {
      errors.push({ rowNumber: rowNum, field: "institutional_ref", message: "Duplicate institutional_ref in CSV batch." });
      continue;
    }
    if (!displayName || displayName.length < 2) {
      errors.push({ rowNumber: rowNum, field: "display_name", message: "display_name is required." });
      continue;
    }
    if (!secondaryVerifier || secondaryVerifier.length < 3) {
      errors.push({ rowNumber: rowNum, field: "secondary_verifier", message: "secondary_verifier is required (min 3 chars)." });
      continue;
    }
    if (rawEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawEmail)) {
      errors.push({ rowNumber: rowNum, field: "email", message: "Invalid email format." });
      continue;
    }
    const phoneE164 = rawPhone ? normalizeNigerianPhone(rawPhone) : null;
    if (rawPhone && !phoneE164) {
      errors.push({ rowNumber: rowNum, field: "phone", message: "Phone must be a valid Nigerian number (+234 or 080...)." });
      continue;
    }

    seenRefs.add(institutionalRef.toUpperCase());
    validRows.push({
      institutionalRef,
      displayName,
      secondaryVerifier,
      email: rawEmail || null,
      phoneE164
    });
  }

  return { validRows, errors, totalRows: lines.length - 1 };
}
