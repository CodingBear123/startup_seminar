import "server-only";
import { asc, eq } from "drizzle-orm";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getDb, schema } from "@akkreditiv/db";

const COOKIE = "demo_user";

export type SessionUser = {
  id: string;
  name: string;
  title: string;
  orgId: string;
  orgName: string;
  orgKind: "company" | "bank";
};

/** Die Demo-Anmeldung hat kein Passwort. In Produktion läuft sie nur, wenn sie ausdrücklich aktiviert ist. */
export function demoLoginAllowed(): boolean {
  return process.env.NODE_ENV !== "production" || process.env.DEMO_LOGIN === "1";
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const isUuid = (v: string) => UUID.test(v);

async function loadUser(id: string): Promise<SessionUser | null> {
  if (!isUuid(id)) return null;
  const [row] = await getDb()
    .select({
      id: schema.users.id,
      name: schema.users.name,
      title: schema.users.title,
      orgId: schema.users.orgId,
      orgName: schema.organisations.name,
      orgKind: schema.organisations.kind,
    })
    .from(schema.users)
    .innerJoin(schema.organisations, eq(schema.users.orgId, schema.organisations.id))
    .where(eq(schema.users.id, id));
  return row ?? null;
}

export async function getUser(): Promise<SessionUser | null> {
  if (!demoLoginAllowed()) return null;
  const id = (await cookies()).get(COOKIE)?.value;
  return id ? loadUser(id) : null;
}

export async function requireUser(): Promise<SessionUser> {
  const user = await getUser();
  if (!user) redirect("/");
  return user;
}

export async function requireBank(): Promise<SessionUser> {
  const user = await requireUser();
  if (user.orgKind !== "bank") redirect("/deals");
  return user;
}

export async function signIn(userId: string): Promise<SessionUser | null> {
  if (!demoLoginAllowed()) return null;
  const user = await loadUser(userId);
  if (!user) return null;
  (await cookies()).set(COOKIE, user.id, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/" });
  return user;
}

export async function signOut() {
  (await cookies()).delete(COOKIE);
}

export async function listPersonas() {
  return getDb()
    .select({ id: schema.users.id, name: schema.users.name, title: schema.users.title, orgKind: schema.organisations.kind })
    .from(schema.users)
    .innerJoin(schema.organisations, eq(schema.users.orgId, schema.organisations.id))
    .orderBy(asc(schema.organisations.kind), asc(schema.users.name));
}
