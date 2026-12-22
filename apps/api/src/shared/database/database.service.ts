import { Injectable, type OnModuleDestroy } from "@nestjs/common";
import { createDatabasePool, type DatabaseConnection } from "@ap-care/db";
import { loadEnv } from "../config/env.js";

/**
 * Lazy PostgreSQL connection pools enforcing least-privilege DB role separation:
 *   - appConnection    : `ally_app_rw` (NOBYPASSRLS, tenant-scoped operations)
 *   - authConnection   : `ally_auth_svc` (NOBYPASSRLS, identity/session lookups ONLY)
 *   - workerConnection : `ally_worker` (NOBYPASSRLS, outbox relay & session sweeper ONLY)
 */
@Injectable()
export class DatabaseService implements OnModuleDestroy {
  private appConn: DatabaseConnection | null = null;
  private authConn: DatabaseConnection | null = null;
  private workerConn: DatabaseConnection | null = null;

  getAppConnection(): DatabaseConnection {
    if (!this.appConn) {
      const env = loadEnv();
      this.appConn = createDatabasePool(env.DATABASE_URL, 10);
    }
    return this.appConn;
  }

  getAuthConnection(): DatabaseConnection {
    if (!this.authConn) {
      const env = loadEnv();
      this.authConn = createDatabasePool(env.DATABASE_AUTH_URL, 5);
    }
    return this.authConn;
  }

  getWorkerConnection(): DatabaseConnection {
    if (!this.workerConn) {
      const env = loadEnv();
      this.workerConn = createDatabasePool(env.DATABASE_WORKER_URL, 3);
    }
    return this.workerConn;
  }

  async onModuleDestroy(): Promise<void> {
    await Promise.all([this.appConn?.close(), this.authConn?.close(), this.workerConn?.close()]);
    this.appConn = null;
    this.authConn = null;
    this.workerConn = null;
  }
}
