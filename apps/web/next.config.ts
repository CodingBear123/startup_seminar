import { resolve } from "node:path";
import type { NextConfig } from "next";

// Die Umgebungsvariablen liegen für alle Pakete gemeinsam im Hauptordner.
try {
  process.loadEnvFile(resolve(process.cwd(), "../../.env"));
} catch {
  // In CI und Produktion kommen die Variablen aus der Umgebung.
}

const nextConfig: NextConfig = {
  transpilePackages: ["@akkreditiv/db", "@akkreditiv/domain"],
  serverExternalPackages: ["pg"],
  outputFileTracingRoot: resolve(process.cwd(), "../.."),
  turbopack: { root: resolve(process.cwd(), "../..") },
  experimental: { serverActions: { bodySizeLimit: "32mb" } },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "same-origin" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
        ],
      },
    ];
  },
};

export default nextConfig;
