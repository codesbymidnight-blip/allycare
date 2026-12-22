#!/usr/bin/env bash
set -euo pipefail
# AP Care — Linux CI/Staging Encrypted Backup & Isolated Restore Drill (NFR-013)
SOURCE_DB="${SOURCE_DB:-ap_care_dev}"
RESTORE_DB="${RESTORE_DB:-ap_care_dr_restore_drill}"
WORKDIR="$(mktemp -d)"
trap 'psql "${DATABASE_SUPERUSER_URL}" -c "DROP DATABASE IF EXISTS ${RESTORE_DB};" >/dev/null 2>&1 || true; rm -rf "${WORKDIR}"' EXIT

START_TS="$(date +%s)"
pg_dump "${DATABASE_SUPERUSER_URL}" -Fc -f "${WORKDIR}/dump.pgc"

node -e '
const crypto = require("node:crypto");
const fs = require("node:fs");
const key = crypto.randomBytes(32);
const iv = crypto.randomBytes(12);
const plain = fs.readFileSync(process.argv[1]);
const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
const enc = Buffer.concat([cipher.update(plain), cipher.final()]);
const tag = cipher.getAuthTag();
fs.writeFileSync(process.argv[2], Buffer.concat([iv, tag, enc]));
const packed = fs.readFileSync(process.argv[2]);
const decipher = crypto.createDecipheriv("aes-256-gcm", key, packed.subarray(0, 12));
decipher.setAuthTag(packed.subarray(12, 28));
fs.writeFileSync(process.argv[3], Buffer.concat([decipher.update(packed.subarray(28)), decipher.final()]));
' "${WORKDIR}/dump.pgc" "${WORKDIR}/dump.pgc.enc" "${WORKDIR}/dump-dec.pgc"

cmp -s "${WORKDIR}/dump.pgc" "${WORKDIR}/dump-dec.pgc"
BASE_URL="${DATABASE_SUPERUSER_URL%/*}"
psql "${DATABASE_SUPERUSER_URL}" -v ON_ERROR_STOP=1 -c "DROP DATABASE IF EXISTS ${RESTORE_DB};" -c "CREATE DATABASE ${RESTORE_DB};"
pg_restore --no-owner --no-privileges -d "${BASE_URL}/${RESTORE_DB}" "${WORKDIR}/dump-dec.pgc" || true

CHECK_SQL="SELECT (SELECT count(*)::int FROM tenants), (SELECT count(*)::int FROM students), (SELECT COALESCE(SUM(CASE WHEN entry_side='DEBIT' THEN amount_kobo ELSE -amount_kobo END),0)::bigint FROM ledger_entries), (SELECT count(*)::int FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='public' AND c.relkind='r' AND c.relname<>'schema_migrations' AND c.relrowsecurity=true AND c.relforcerowsecurity=true);"
SRC="$(psql "${DATABASE_SUPERUSER_URL}" -t -A -c "${CHECK_SQL}")"
RST="$(psql "${BASE_URL}/${RESTORE_DB}" -t -A -c "${CHECK_SQL}")"
test "${SRC}" = "${RST}"
echo "DR_RESTORE_OK elapsed=$(( $(date +%s) - START_TS ))s metrics=${RST}"
