"use server";

import { eq, inArray } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { requireDb } from "@/db";
import { redirects } from "@/db/schema";
import { requireCap } from "@/lib/admin";

type State = { ok?: boolean; error?: string };

const normSource = (s: string) => {
  let p = s.trim();
  try {
    if (/^https?:\/\//i.test(p)) p = new URL(p).pathname;
  } catch {}
  if (!p.startsWith("/")) p = "/" + p;
  return p.replace(/\/+$/, "") + "/";
};

export async function saveRedirect(id: string | null, _prev: State, form: FormData): Promise<State> {
  await requireCap("manage_options");
  const source = normSource(String(form.get("source") ?? ""));
  const destination = String(form.get("destination") ?? "").trim();
  const code = Number(form.get("code")) === 302 ? 302 : 301;
  if (source === "/") return { error: "Add the old URL to redirect from." };
  if (!/^(\/|https?:\/\/)/.test(destination)) return { error: "The destination must start with / or https://" };
  if (normSource(destination) === source) return { error: "A URL can't redirect to itself." };
  const db = requireDb();
  try {
    if (id) await db.update(redirects).set({ source, destination, code }).where(eq(redirects.id, id));
    else await db.insert(redirects).values({ source, destination, code });
  } catch {
    return { error: "A redirect for that source already exists." };
  }
  revalidatePath("/admin/rank-math/redirections/");
  // Old URLs may be cached as 404s or as earlier redirects.
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function toggleRedirects(ids: string[], enabled: boolean) {
  await requireCap("manage_options");
  if (ids.length) await requireDb().update(redirects).set({ enabled }).where(inArray(redirects.id, ids));
  revalidatePath("/admin/rank-math/redirections/");
  // Old URLs may be cached as 404s or as earlier redirects.
  revalidatePath("/", "layout");
}

export async function deleteRedirects(ids: string[]) {
  await requireCap("manage_options");
  if (ids.length) await requireDb().delete(redirects).where(inArray(redirects.id, ids));
  revalidatePath("/admin/rank-math/redirections/");
  // Old URLs may be cached as 404s or as earlier redirects.
  revalidatePath("/", "layout");
}
