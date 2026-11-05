import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

export * as schema from "./schema";
export type Db = NodePgDatabase<typeof schema>;

declare global {
  // Verhindert im Dev-Modus neue Verbindungspools bei jedem Neuladen.
  var __akkreditivDb: { pool: Pool; db: Db } | undefined;
}

export function getPool(): Pool {
  return connection().pool;
}

export function getDb(): Db {
  return connection().db;
}

function connection() {
  if (!globalThis.__akkreditivDb) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) throw new Error("DATABASE_URL fehlt. Kopiere .env.example nach .env.");
    const pool = new Pool({ connectionString, max: 10 });
    globalThis.__akkreditivDb = { pool, db: drizzle(pool, { schema }) };
  }
  return globalThis.__akkreditivDb;
}
