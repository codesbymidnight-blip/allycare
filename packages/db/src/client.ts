import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema/index.js";

export type ApCareDatabase = NodePgDatabase<typeof schema>;

export interface DatabaseConnection {
  readonly pool: Pool;
  readonly db: ApCareDatabase;
  close(): Promise<void>;
}

export function createDatabasePool(connectionString: string, maxConnections = 10): DatabaseConnection {
  const pool = new Pool({
    connectionString,
    max: maxConnections,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 5_000,
    statement_timeout: 15_000
  });
  const db = drizzle(pool, { schema });

  return {
    pool,
    db,
    async close() {
      await pool.end();
    }
  };
}
