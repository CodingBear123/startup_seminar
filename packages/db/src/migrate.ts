import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { getDb, getPool } from "./index";

const here = dirname(fileURLToPath(import.meta.url));
await migrate(getDb(), { migrationsFolder: join(here, "../migrations") });
await getPool().end();
console.log("Migrationen angewendet.");
