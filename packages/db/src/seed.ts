import { resetDemo } from "./demo";
import { getDb, getPool } from "./index";

await resetDemo(getDb());
await getPool().end();
console.log("Demodaten angelegt.");
