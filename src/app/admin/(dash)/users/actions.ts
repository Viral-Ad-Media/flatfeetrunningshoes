"use server";

import { and, eq, inArray, ne } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { requireDb } from "@/db";
import { account, user as users } from "@/db/schema";
import { requireCap, requireUser } from "@/lib/admin";
import { getAuth, internalCreateToken, isAdminEmail } from "@/lib/auth";
import { asRole, ROLES } from "@/lib/roles";

type State = { ok?: boolean; error?: string; message?: string; id?: string };

async function setPassword(userId: string, password: string) {
  const ctx = await getAuth().$context;
  const hash = await ctx.password.hash(password);
  await requireDb().update(account).set({ password: hash, updatedAt: new Date() }).where(and(eq(account.userId, userId), eq(account.providerId, "credential")));
}

export async function createUser(_prev: State, form: FormData): Promise<State> {
  await requireCap("list_users");
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const name = String(form.get("name") ?? "").trim() || email;
  const password = String(form.get("password") ?? "");
  const role = asRole(String(form.get("role")));
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return { error: "Please enter a valid email address." };
  if (password.length < 12) return { error: "Passwords need at least 12 characters." };
  try {
    const res = await getAuth().api.signUpEmail({ body: { email, password, name }, headers: new Headers({ "x-internal-create": internalCreateToken() }) });
    const id = res.user.id;
    await requireDb().update(users).set({ role: isAdminEmail(email) ? "administrator" : role }).where(eq(users.id, id));
    revalidatePath("/admin/users/");
    return { ok: true, message: "New user created.", id };
  } catch (e) {
    const msg = e instanceof Error ? e.message : "";
    return { error: /exist/i.test(msg) ? "Sorry, that email address is already used!" : msg || "Could not create the user." };
  }
}

/** Edit User (admins) and Profile (everyone, own account only, no role change). */
export async function updateUser(id: string, _prev: State, form: FormData): Promise<State> {
  const me = await requireUser();
  const self = me.id === id;
  if (!self) await requireCap("list_users");
  const db = requireDb();
  const name = String(form.get("name") ?? "").trim();
  const bio = String(form.get("bio") ?? "").trim();
  const pw = String(form.get("password") ?? "");
  const set: Partial<typeof users.$inferInsert> = { name, bio, updatedAt: new Date() };
  if (!self && form.has("role")) {
    const [target] = await db.select({ email: users.email }).from(users).where(eq(users.id, id));
    set.role = target && isAdminEmail(target.email) ? "administrator" : asRole(String(form.get("role")));
  }
  if (!name) return { error: "Please enter a display name." };
  await db.update(users).set(set).where(eq(users.id, id));
  if (pw) {
    if (pw.length < 12) return { error: "Passwords need at least 12 characters." };
    await setPassword(id, pw);
  }
  revalidatePath("/admin/", "layout");
  return { ok: true, message: self ? "Profile updated." : "User updated." };
}

export async function changeRoles(ids: string[], role: string) {
  const me = await requireCap("list_users");
  if (!(ROLES as readonly string[]).includes(role)) return { error: "Unknown role." };
  const targets = ids.filter((i) => i !== me.id);
  const db = requireDb();
  const rows = targets.length ? await db.select({ id: users.id, email: users.email }).from(users).where(inArray(users.id, targets)) : [];
  const allowed = rows.filter((r) => !isAdminEmail(r.email)).map((r) => r.id);
  if (allowed.length) await db.update(users).set({ role }).where(inArray(users.id, allowed));
  revalidatePath("/admin/users/");
  return { ok: true, skipped: ids.length - allowed.length };
}

export async function deleteUsers(ids: string[]) {
  const me = await requireCap("list_users");
  const db = requireDb();
  const targets = ids.filter((i) => i !== me.id);
  const rows = targets.length ? await db.select({ id: users.id, email: users.email }).from(users).where(inArray(users.id, targets)) : [];
  const del = rows.filter((r) => !isAdminEmail(r.email)).map((r) => r.id);
  // Their posts stay and show no author, like reassigning on delete.
  if (del.length) await db.delete(users).where(and(inArray(users.id, del), ne(users.id, me.id)));
  revalidatePath("/admin/users/");
  return { ok: true };
}
