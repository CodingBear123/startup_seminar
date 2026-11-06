"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { parseShares } from "@seminar/domain";
import { advanceOneMonth, buyShares, resetToStart, sellShares } from "./store";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function text(form: FormData, name: string): string {
  const value = form.get(name);
  return typeof value === "string" ? value.trim() : "";
}

export async function buyAction(form: FormData) {
  const slug = text(form, "slug");
  const raw = text(form, "shares");
  const back = (error: string) => redirect(`/haeuser/${encodeURIComponent(slug)}/kaufen?fehler=${error}&anteile=${encodeURIComponent(raw)}`);

  const shares = parseShares(raw);
  const displayName = text(form, "displayName");
  const requestKey = text(form, "requestKey");
  if (shares === null) back("anteile");
  if (displayName.length < 2 || displayName.length > 40) back("name");
  if (!UUID.test(requestKey)) back("formular");

  const result = await buyShares({ requestKey, slug, shares: shares!, displayName });
  if (!result.ok) back(result.error === "not_enough_shares" ? "ausverkauft" : "anteile");

  revalidatePath("/", "layout");
  redirect(`/portfolio?gekauft=${encodeURIComponent(slug)}&anteile=${shares}`);
}

export async function sellAction(form: FormData) {
  const slug = text(form, "slug");
  const raw = text(form, "shares");
  const back = (error: string) => redirect(`/portfolio/${encodeURIComponent(slug)}/verkaufen?fehler=${error}`);

  const shares = parseShares(raw);
  const requestKey = text(form, "requestKey");
  if (shares === null) back("anteile");
  if (!UUID.test(requestKey)) back("formular");

  const result = await sellShares({ requestKey, slug, shares: shares!});
  if (!result.ok) back(result.error === "not_enough_shares" ? "bestand" : "anteile");

  revalidatePath("/", "layout");
  redirect(`/portfolio?verkauft=${encodeURIComponent(slug)}&anteile=${shares}`);
}

export async function advanceMonthAction() {
  await advanceOneMonth();
  revalidatePath("/portfolio");
  redirect("/portfolio");
}

export async function resetAction() {
  await resetToStart();
  revalidatePath("/", "layout");
  redirect("/");
}
