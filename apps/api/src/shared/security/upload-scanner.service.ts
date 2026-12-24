/**
 * TC-SEC-09 & TC-SEC-17: Upload malware/EICAR, MIME magic-byte, size & SSRF validation guards.
 * Pure Node utility (zero external network calls).
 */

export const EICAR_TEST_SIGNATURE =
  "X5O!P%@AP[4\\PZX54(P^)7CC)7}$EICAR-STANDARD-ANTIVIRUS-TEST-FILE!$H+H*";

export const DEFAULT_MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MiB

export type UploadScanResult =
  | { readonly ok: true; readonly quarantined: false }
  | {
      readonly ok: false;
      readonly status: 413 | 422;
      readonly quarantined: boolean;
      readonly reason: "file_too_large" | "malware_detected" | "mime_magic_mismatch";
    };

export function scanUploadBuffer(input: {
  readonly buffer: Buffer;
  readonly expectedType: "pdf" | "csv";
  readonly maxBytes?: number;
}): UploadScanResult {
  const maxBytes = input.maxBytes ?? DEFAULT_MAX_UPLOAD_BYTES;
  if (input.buffer.byteLength > maxBytes) {
    return { ok: false, status: 413, quarantined: false, reason: "file_too_large" };
  }

  const ascii = input.buffer.toString("latin1");
  if (ascii.includes(EICAR_TEST_SIGNATURE)) {
    return { ok: false, status: 422, quarantined: true, reason: "malware_detected" };
  }

  // Block Windows PE ("MZ") & Linux ELF executables regardless of extension.
  const isPe = input.buffer.length >= 2 && input.buffer[0] === 0x4d && input.buffer[1] === 0x5a;
  const isElf =
    input.buffer.length >= 4 &&
    input.buffer[0] === 0x7f &&
    input.buffer[1] === 0x45 &&
    input.buffer[2] === 0x4c &&
    input.buffer[3] === 0x46;

  if (isPe || isElf) {
    return { ok: false, status: 422, quarantined: true, reason: "mime_magic_mismatch" };
  }

  if (input.expectedType === "pdf") {
    const header = input.buffer.subarray(0, 5).toString("ascii");
    if (header !== "%PDF-") {
      return { ok: false, status: 422, quarantined: false, reason: "mime_magic_mismatch" };
    }
  }

  return { ok: true, quarantined: false };
}

function isPrivateOrMetadataHost(hostname: string): boolean {
  const lower = hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (
    lower === "localhost" ||
    lower === "::1" ||
    lower === "0.0.0.0" ||
    lower.endsWith(".localhost") ||
    lower.endsWith(".local") ||
    lower.endsWith(".internal")
  ) {
    return true;
  }

  // IPv4 literal checks for loopback, link-local metadata (169.254.*), RFC 1918 private ranges.
  const ipv4 = lower.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ipv4) {
    const a = Number(ipv4[1]);
    const b = Number(ipv4[2]);
    if (a === 127 || a === 10 || a === 0) return true;
    if (a === 169 && b === 254) return true;
    if (a === 192 && b === 168) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
  }

  return false;
}

export function assertSafeExternalHttpsUrl(rawUrl: string): URL {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new Error("ERR_SSRF_BLOCKED: invalid URL format");
  }
  if (parsed.protocol !== "https:") {
    throw new Error(`ERR_SSRF_BLOCKED: only https URLs are permitted (received ${parsed.protocol})`);
  }
  if (parsed.username || parsed.password) {
    throw new Error("ERR_SSRF_BLOCKED: embedded URL credentials are forbidden");
  }
  if (isPrivateOrMetadataHost(parsed.hostname)) {
    throw new Error(`ERR_SSRF_BLOCKED: private, loopback, or metadata host forbidden (${parsed.hostname})`);
  }
  return parsed;
}
