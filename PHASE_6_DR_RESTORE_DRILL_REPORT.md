# AP Care — Phase 6 Live Encrypted DR Backup & Isolated Restore Drill Report (`NFR-013`)

| Field | Value |
|---|---|
| **Executed At (UTC)** | `2026-12-22` |
| **Scripts** | [`infra/scripts/dr-restore-drill.ps1`](infra/scripts/dr-restore-drill.ps1) (Windows/Docker) · [`infra/scripts/dr-restore-drill.sh`](infra/scripts/dr-restore-drill.sh) (Linux CI/staging) |
| **Source Database** | `ap_care_dev` (Docker `postgres:16-alpine`, `0001`–`0007` migrated, **`10,000` synthetic students**) |
| **Isolated Restore Target** | `ap_care_dr_restore_drill` (created fresh, verified, and dropped automatically) |
| **Result** | **`PASS`** *(zero data loss, zero ledger variance, `44/44 FORCE RLS` intact)* |

---

## 1. Drill Steps & Exact Verified Output

1. **`pg_dump -Fc`** against live `10,000`-student `ap_care_dev` → **`453,430` bytes** (`SHA-256: 21f2e42add0b66ba9deb07c0887a208886fa3c3e1c83d9ef8381475fcc12f6bb`).
2. **AES-256-GCM encryption & decryption round-trip** with authenticated tag verification; decrypted `SHA-256` matched source byte-for-byte.
3. **Isolated `pg_restore`** into ephemeral database `ap_care_dr_restore_drill`.
4. **Post-restore SQL verification** (`tenants | students | audit_events | ledger_variance_kobo | force_rls_tables`):
   - `DR_SOURCE_METRICS  = 2|10000|0|0|44`
   - `DR_RESTORE_METRICS = 2|10000|0|0|44`
5. **Cleanup:** Dropped `ap_care_dr_restore_drill` and wiped temporary directory outside Git repository.
6. **Measured Total Elapsed Time (dump + encrypt + decrypt + restore + verify):** **`7.73 seconds`** *(local Docker `10,000`-student baseline; re-measure against full managed cloud backup/PITR before Gate B).*

---

## 2. Production Gate B Follow-Up
- Provision managed cloud encrypted automated backups + point-in-time recovery (PITR) after `DEC-017` (cloud region / NDPA residency) clears.
- Re-run `dr-restore-drill.sh` against a staging snapshot with populated `ledger_entries` and `audit_events` to verify approved RPO/RTO targets in writing (`RELEASE_CHECKLIST.md` §B.5).
