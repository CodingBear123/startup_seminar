import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["packages/**/*.test.ts", "apps/web/lib/**/*.test.ts"],
    // Die Datenbanktests teilen sich eine Testdatenbank und laufen deshalb nacheinander.
    fileParallelism: false,
  },
  resolve: {
    // Ausserhalb von Next.js wirft «server-only» beim Import. In den Tests ist der Store trotzdem Servercode.
    alias: { "server-only": fileURLToPath(new URL("./node_modules/server-only/empty.js", import.meta.url)) },
  },
});
