import { sql } from "drizzle-orm";
import type { RoleCode } from "@ap-care/shared";
import type { ApCareDatabase, DatabaseConnection } from "./client.js";

export interface TenantTransactionContext {
  readonly tenantId?: string | null;
  readonly userId?: string | null;
  readonly role: RoleCode;
  readonly labId?: string | null;
  readonly breakGlassGrantId?: string | null;
}

/**
 * Runs a callback inside ONE PostgreSQL transaction with transaction-scoped
 * `SET LOCAL` session variables so pooled connections NEVER bleed tenant context.
 * (DATABASE_ARCHITECTURE.md / ARC-006, MULTI_TENANCY_ARCHITECTURE.md / ARC-008)
 */
export async function withTenantTransaction<T>(
  conn: DatabaseConnection,
  ctx: TenantTransactionContext,
  fn: (tx: Parameters<Parameters<ApCareDatabase["transaction"]>[0]>[0]) => Promise<T>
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
