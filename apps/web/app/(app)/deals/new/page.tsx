import { redirect } from "next/navigation";
import { NewDealForm } from "@/components/new-deal-form";
import { listBanks, listSellers } from "@/lib/queries";
import { requireUser } from "@/lib/session";

export default async function NewDealPage() {
  const user = await requireUser();
  if (user.orgKind !== "company") redirect("/bank");
  const [sellers, banks] = await Promise.all([listSellers(user), listBanks()]);
  return (
    <div className="stack" style={{ "--gap": "1.5rem", maxWidth: "56rem" } as React.CSSProperties}>
      <div>
        <h1>Neuen Deal anlegen</h1>
        <p className="soft prose-width">Du bist der Käufer. Geld fliesst erst, nachdem der Verkäufer angenommen hat und du den Betrag überwiesen hast.</p>
      </div>
      <NewDealForm sellers={sellers} banks={banks} />
    </div>
  );
}
