import type { Metadata } from "next";
import { Street } from "@/components/house";
import { listProperties } from "@/lib/store";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Häuser" };

export default async function HousesPage() {
  const properties = await listProperties();
  return (
    <main className="page">
      <h1>Häuser</h1>
      <p className="lead">Jedes farbige Steinchen ist bereits verkauft. Die gestrichelte Linie markiert das Mindestziel, ab dem das Haus gekauft wird.</p>
      <Street properties={properties} />
    </main>
  );
}
