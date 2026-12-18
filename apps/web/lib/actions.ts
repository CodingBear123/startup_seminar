"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { SAVINGS_MINIMUM_MINOR, parseShares } from "@seminar/domain";
import { advanceOneYear, buyShares, resetToStart, sellShares, setSavingsPlan, stopSavingsPlan } from "./store";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function text(form: FormData, name: string): string {
  const value = form.get(name);
  return typeof value === "string" ? value.trim() : "";
}

export async function buyAction(form: FormData) {
  const slug = text(form, "slug");
  const raw = text(form, "shares");
  const back: (error: string) => never = (error) => redirect(`/haeuser/${encodeURIComponent(slug)}/kaufen?fehler=${error}&anteile=${encodeURIComponent(raw)}`);

  const shares = parseShares(raw);
  const displayName = text(form, "displayName");
  const requestKey = text(form, "requestKey");
  if (shares === null) back("anteile");
  if (displayName.length < 2 || displayName.length > 40) back("name");
  if (!UUID.test(requestKey)) back("formular");

  const result = await buyShares({ requestKey, slug, shares, displayName });
  if (!result.ok) back(result.error === "not_enough_shares" ? "ausverkauft" : result.error === "below_minimum" ? "minimum" : "anteile");

  revalidatePath("/", "layout");
  redirect(`/portfolio?gekauft=${encodeURIComponent(slug)}&anteile=${shares}`);
}

export async function sellAction(form: FormData) {
  const slug = text(form, "slug");
  const raw = text(form, "shares");
  const back: (error: string) => never = (error) => redirect(`/portfolio/${encodeURIComponent(slug)}/verkaufen?fehler=${error}`);

  const shares = parseShares(raw);
  const requestKey = text(form, "requestKey");
  if (shares === null) back("anteile");
  if (!UUID.test(requestKey)) back("formular");

  const result = await sellShares({ requestKey, slug, shares });
  if (!result.ok) back(result.error === "not_enough_shares" ? "bestand" : result.error === "market_closed" ? "zweitmarkt" : "anteile");

  revalidatePath("/", "layout");
  redirect(`/portfolio?verkauft=${encodeURIComponent(slug)}&anteile=${shares}`);
}

export async function advanceYearAction() {
  const result = await advanceOneYear();
  revalidatePath("/", "layout");
  const params = new URLSearchParams({ jahr: "1", miete: String(result.earnedMinor), gespart: String(result.savedShares) });
  if (result.reached.length > 0) params.set("ziel", result.reached.join(", "));
  if (result.opened.length > 0) params.set("bezug", result.opened.join(", "));
  if (result.planFull) params.set("voll", result.planFull);
  redirect(`/portfolio?${params}`);
}

const SAVINGS_RATES = new Set([50, 100, 200, 500]);

export async function savingsPlanAction(form: FormData) {
  const slug = text(form, "slug");
  const rate = Number(text(form, "rate"));
  const displayName = text(form, "displayName") || "Du";
  const back: (error: string) => never = (error) => redirect(`/haeuser/${encodeURIComponent(slug)}?fehler=${error}#sparplan`);
  if (!SAVINGS_RATES.has(rate) || rate * 100 < SAVINGS_MINIMUM_MINOR) back("sparplan");
  if (displayName.length < 2 || displayName.length > 40) back("name");
  if (!(await setSavingsPlan({ slug, monthlyMinor: rate * 100, displayName }))) back("sparplan");
  revalidatePath("/", "layout");
  redirect(`/portfolio?sparplan=${encodeURIComponent(slug)}`);
}

export async function stopSavingsAction() {
  await stopSavingsPlan();
  revalidatePath("/portfolio");
  redirect("/portfolio");
}

export async function resetAction() {
  await resetToStart();
  revalidatePath("/", "layout");
  redirect("/");
}
