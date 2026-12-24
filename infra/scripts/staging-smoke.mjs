/**
 * AP Care — Tier-0 Staging Post-Deploy Smoke Check (RELEASE_CHECKLIST.md §A.4)
 * Usage: API_URL=http://127.0.0.1:3001 [WEB_URL=http://127.0.0.1:3000] node infra/scripts/staging-smoke.mjs
 */
const apiUrl = (process.env.API_URL ?? "http://127.0.0.1:3001").replace(/\/$/, "");
const webUrl = process.env.WEB_URL ? process.env.WEB_URL.replace(/\/$/, "") : null;

function assert(cond, msg) {
  if (!cond) {
    console.error(`SMOKE FAIL: ${msg}`);
    process.exit(1);
  }
}

async function main() {
  const live = await fetch(`${apiUrl}/health/live`);
  assert(live.status === 200, `/health/live expected 200, got ${live.status}`);
  assert(live.headers.get("x-content-type-options") === "nosniff", "missing nosniff header");
  assert(live.headers.get("referrer-policy") === "no-referrer", "missing no-referrer header");
  assert(
    String(live.headers.get("content-security-policy") ?? "").includes("frame-ancestors 'none'"),
    "missing frame-ancestors 'none' in CSP"
  );
  if (process.env.REQUIRE_SYNTHETIC_HEADER !== "false") {
    assert(
      live.headers.get("x-ally-env") === "synthetic-load",
      "expected x-ally-env: synthetic-load on non-production staging target"
    );
  }

  const ready = await fetch(`${apiUrl}/health/ready`);
  assert(ready.status === 200, `/health/ready expected 200, got ${ready.status}`);

  const unauthBootstrap = await fetch(`${apiUrl}/api/v1/workspaces/student/bootstrap`);
  assert(
    unauthBootstrap.status === 401,
    `unauthenticated /workspaces/student/bootstrap expected 401, got ${unauthBootstrap.status}`
  );

  if (webUrl) {
    const signIn = await fetch(`${webUrl}/auth/sign-in`);
    assert(signIn.status === 200, `${webUrl}/auth/sign-in expected 200, got ${signIn.status}`);
    const html = await signIn.text();
    assert(html.includes("SYNTHETIC DEMO DATA"), "missing SYNTHETIC DEMO DATA banner on /auth/sign-in");
    assert(!/method=["']GET["']/i.test(html), "unexpected GET form detected on /auth/sign-in");
  }

  console.log(
    JSON.stringify({
      status: "SMOKE_PASS",
      checkedAtUtc: new Date().toISOString(),
      apiUrl,
      webUrl: webUrl ?? "skipped"
    })
  );
}

main().catch((err) => {
  console.error("Staging smoke failed:", err);
  process.exit(1);
});
