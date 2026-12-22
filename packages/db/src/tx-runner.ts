import { sql } from "drizzle-orm";
import type { RoleCode } from "@ap-care/shared";
import type { ApCareDatabase, DatabaseConnection } from "./client.js";

export type DbTransaction = Parameters<Parameters<ApCareDatabase["transaction"]>[0]>[0];

export interface TenantTransactionContext {
  readonly tenantId?: string | null;
  readonly userId?: string | null;
  readonly role: RoleCode;
  readonly labId?: string | null;
  readonly breakGlassGrantId?: string | null;
}

/**
 * Runs a callback inside ONE PostgreSQL transaction with transaction-scoped
 * `set_config(..., true)` (equivalent to `SET LOCAL`) so pooled connections
 * NEVER bleed tenant/actor/role context across requests.
 * (DATABASE_ARCHITECTURE.md / ARC-006, MULTI_TENANCY_ARCHITECTURE.md / ARC-008)
 */
export async function withTenantTransaction<T>(
  conn: DatabaseConnection,
  ctx: TenantTransactionContext,
  fn: (tx: DbTransaction) => Promise<T>
): Promise<T> {
  return conn.db.transaction(async (tx) => {
    await tx.execute(sql`SELECT set_config('app.current_tenant_id', ${ctx.tenantId ?? ""}, true)`);
    await tx.execute(sql`SELECT set_config('app.current_user_id', ${ctx.userId ?? ""}, true)`);
    await tx.execute(sql`SELECT set_config('app.current_role', ${ctx.role}, true)`);
    await tx.execute(sql`SELECT set_config('app.current_lab_id', ${ctx.labId ?? ""}, true)`);
    await tx.execute(
      sql`SELECT set_config('app.break_glass_grant_id', ${ctx.breakGlassGrantId ?? ""}, true)`
    );
    return fn(tx);
  });
}

/**
 * Runs an authentication/session transaction strictly using the narrow
 * `ally_auth_svc` connection with optional actor context for audit tagging.
 */
export async function withAuthServiceTransaction<T>(
  authConn: DatabaseConnection,
  ctx: { readonly userId?: string | null; readonly tenantId?: string | null; readonly role?: RoleCode | null },
  fn: (tx: DbTransaction) => Promise<T>
): Promise<T> {
  return authConn.db.transaction(async (tx) => {
    await tx.execute(sql`SELECT set_config('app.current_tenant_id', ${ctx.tenantId ?? ""}, true)`);
    await tx.execute(sql`SELECT set_config('app.current_user_id', ${ctx.userId ?? ""}, true)`);
    await tx.execute(sql`SELECT set_config('app.current_role', ${ctx.role ?? ""}, true)`);
    return fn(tx);
  });
}

/**
 * Runs a background worker transaction strictly using `ally_worker` role.
 */
export async function withWorkerTransaction<T>(
  workerConn: DatabaseConnection,
  fn: (tx: DbTransaction) => Promise<T>
): Promise<T> {
  return workerConn.db.transaction(async (tx) => {
    await tx.execute(sql`SELECT set_config('app.current_tenant_id', '', true)`);
    await tx.execute(sql`SELECT set_config('app.current_user_id', '', true)`);
    await tx.execute(sql`SELECT set_config('app.current_role', 'SYSTEM_WORKER', true)`);
    return fn(tx);
  });
}
