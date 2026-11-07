import type { Metadata } from "next";
import Link from "next/link";
import { Street } from "@/components/house";
import { listProperties } from "@/lib/store";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Immobilien" };

const FILTERS = [
  { key: "", label: "Alle" },
  { key: "offen", label: "Noch offen" },
  { key: "fast-voll", label: "Fast voll" },
];

export default async function HousesPage({ searchParams }: { searchParams: Promise<{ q?: string; filter?: string }> }) {
  const { q = "", filter = "" } = await searchParams;
  const query = q.trim().toLowerCase();
  const properties = (await listProperties()).filter((property) => {
    const share = property.sharesSold / property.sharesOffered;
    if (filter === "offen" && share >= 1) return false;
    if (filter === "fast-voll" && (share < 0.7 || share >= 1)) return false;
    return !query || `${property.name} ${property.city} ${property.postalCode}`.toLowerCase().includes(query);
  });

  return (
    <main>
      <div className="market-head">
        <div className="market-head-inner">
          <h1>Immobilien</h1>
          <p className="lead">Jedes farbige Steinchen ist bereits verkauft. Die gestrichelte Linie markiert das Mindestziel, ab dem die Immobilie gekauft wird.</p>
          <div className="chips" role="group" aria-label="Immobilien filtern">
            {FILTERS.map((item) => {
              const params = new URLSearchParams();
              if (q) params.set("q", q);
              if (item.key) params.set("filter", item.key);
              const search = params.toString();
              return <Link key={item.label} href={search ? `/haeuser?${search}` : "/haeuser"} className="chip" aria-current={item.key === filter ? "true" : undefined}>{item.label}</Link>;
            })}
          </div>
        </div>
      </div>
      <div className="page">
        {properties.length > 0 ? (
          <Street properties={properties} />
        ) : (
          <div className="empty">
            <p>Keine Immobilie passt zu dieser Suche. Suche nach einem Ort oder einer PLZ.</p>
            <Link href="/haeuser" className="button">Alle Immobilien ansehen</Link>
          </div>
        )}
      </div>
    </main>
  );
}
