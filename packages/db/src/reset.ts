import { getPool } from "./index";

const url = new URL(process.env.DATABASE_URL ?? "");
if (!["localhost", "127.0.0.1", "::1", "[::1]"].includes(url.hostname)) {
  throw new Error(`Zurücksetzen ist nur auf lokalen Datenbanken erlaubt, nicht auf ${url.hostname}.`);
}
const pool = getPool();
await pool.query("drop schema if exists public cascade; create schema public; drop schema if exists drizzle cascade;");
await pool.end();
console.log(`Datenbank ${url.pathname.slice(1)} geleert.`);
