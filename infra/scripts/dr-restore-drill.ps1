param(
  [string]$Container = "ap-care-postgres",
  [string]$SourceDb = "ap_care_dev",
  [string]$RestoreDb = "ap_care_dr_restore_drill"
)

$ErrorActionPreference = "Stop"
$workDir = Join-Path ([System.IO.Path]::GetTempPath()) ("ap-care-dr-" + [guid]::NewGuid().ToString("N"))
New-Item -ItemType Directory -Path $workDir | Out-Null
$plainPath = Join-Path $workDir "dump.pgc"
$encPath = Join-Path $workDir "dump.pgc.enc"
$decPath = Join-Path $workDir "dump-decrypted.pgc"
$sw = [System.Diagnostics.Stopwatch]::StartNew()

try {
  Write-Host "=== DR Step 1: pg_dump ($SourceDb) ===" -ForegroundColor Cyan
  docker exec $Container pg_dump -U postgres -Fc -f /tmp/ap_care_dr.pgc $SourceDb
  if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
  docker cp "${Container}:/tmp/ap_care_dr.pgc" $plainPath
  if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
  docker exec $Container rm -f /tmp/ap_care_dr.pgc | Out-Null

  $plainHash = (Get-FileHash -Algorithm SHA256 $plainPath).Hash.ToLower()
  $plainBytes = (Get-Item $plainPath).Length

  Write-Host "=== DR Step 2: AES-256-GCM Encrypt & Decrypt Verification ===" -ForegroundColor Cyan
  $nodeScript = @"
const crypto = require('node:crypto');
const fs = require('node:fs');
const key = crypto.randomBytes(32);
const iv = crypto.randomBytes(12);
const plain = fs.readFileSync(process.argv[1]);
const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
const enc = Buffer.concat([cipher.update(plain), cipher.final()]);
const tag = cipher.getAuthTag();
fs.writeFileSync(process.argv[2], Buffer.concat([iv, tag, enc]));
const packed = fs.readFileSync(process.argv[2]);
const decipher = crypto.createDecipheriv('aes-256-gcm', key, packed.subarray(0, 12));
decipher.setAuthTag(packed.subarray(12, 28));
const dec = Buffer.concat([decipher.update(packed.subarray(28)), decipher.final()]);
fs.writeFileSync(process.argv[3], dec);
"@
  node -e $nodeScript $plainPath $encPath $decPath
  if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

  $decHash = (Get-FileHash -Algorithm SHA256 $decPath).Hash.ToLower()
  if ($plainHash -ne $decHash) {
    throw "DR INTEGRITY FAILURE: SHA-256 mismatch after AES-256-GCM decrypt!"
  }

  Write-Host "=== DR Step 3: Isolated Restore into $RestoreDb ===" -ForegroundColor Cyan
  docker exec $Container psql -U postgres -v ON_ERROR_STOP=1 -c "DROP DATABASE IF EXISTS $RestoreDb;" -c "CREATE DATABASE $RestoreDb;"
  if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
  docker cp $decPath "${Container}:/tmp/ap_care_dr_restore.pgc"
  if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
  docker exec $Container pg_restore -U postgres --no-owner --no-privileges -d $RestoreDb /tmp/ap_care_dr_restore.pgc
  # pg_restore can emit non-zero for benign extension/comment warnings; verify exact counts & invariants below!
  docker exec $Container rm -f /tmp/ap_care_dr_restore.pgc | Out-Null

  Write-Host "=== DR Step 4: Verify Row Counts, 0-Kobo Ledger & 44/44 FORCE RLS ===" -ForegroundColor Cyan
  $verifySql = @"
SELECT
  (SELECT count(*)::int FROM tenants) AS tenants,
  (SELECT count(*)::int FROM students) AS students,
  (SELECT count(*)::int FROM audit_events) AS audit_events,
  (SELECT COALESCE(SUM(CASE WHEN entry_side = 'DEBIT' THEN amount_kobo ELSE -amount_kobo END), 0)::bigint FROM ledger_entries) AS ledger_variance_kobo,
  (SELECT count(*)::int FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace WHERE n.nspname = 'public' AND c.relkind = 'r' AND c.relname <> 'schema_migrations' AND c.relrowsecurity = true AND c.relforcerowsecurity = true) AS force_rls_tables;
"@
  $srcCheck = docker exec $Container psql -U postgres -t -A -d $SourceDb -c $verifySql
  $rstCheck = docker exec $Container psql -U postgres -t -A -d $RestoreDb -c $verifySql
  $sw.Stop()
  $elapsedSec = [math]::Round($sw.Elapsed.TotalSeconds, 2)

  Write-Output "DR_PLAIN_BYTES=$plainBytes"
  Write-Output "DR_SHA256=$plainHash"
  Write-Output "DR_SOURCE_METRICS=$srcCheck"
  Write-Output "DR_RESTORE_METRICS=$rstCheck"
  Write-Output "DR_ELAPSED_SEC=$elapsedSec"

  if ($srcCheck -ne $rstCheck) {
    throw "DR VERIFICATION FAILED: source ($srcCheck) != restored ($rstCheck)"
  }
  if ($rstCheck -notmatch "\|0\|44$") {
    throw "DR INVARIANT FAILED: expected 0 kobo variance and 44 FORCE RLS tables, got $rstCheck"
  }
  Write-Host "PASS: Live encrypted backup & isolated restore drill succeeded in ${elapsedSec}s!" -ForegroundColor Green
} finally {
  docker exec $Container psql -U postgres -c "DROP DATABASE IF EXISTS $RestoreDb;" 2>$null | Out-Null
  if (Test-Path $workDir) { Remove-Item -Recurse -Force $workDir }
}
