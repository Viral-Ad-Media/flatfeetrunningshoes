"use server";

import { revalidatePath } from "next/cache";
import { requireDb } from "@/db";
import { settings } from "@/db/schema";
import { requireCap, requireUser } from "@/lib/admin";
import { DEFAULT_SETTINGS, type SettingKey } from "@/lib/settings";
import { can } from "@/lib/roles";

export async function saveSettings(values: Partial<Record<SettingKey, string>>) {
  await requireCap("manage_options");
  const db = requireDb();
  for (const [key, value] of Object.entries(values)) {
    if (!(key in DEFAULT_SETTINGS) || typeof value !== "string") continue;
    await db.insert(settings).values({ key, value }).onConflictDoUpdate({ target: settings.key, set: { value } });
  }
  revalidatePath("/", "layout");
  return { ok: true };
}

/** Form-friendly wrapper used by the Settings screens. */
export async function saveSettingsForm(_prev: { ok?: boolean; error?: string }, form: FormData): Promise<{ ok?: boolean; error?: string }> {
  const values: Partial<Record<SettingKey, string>> = {};
  for (const [k, v] of form.entries()) if (k in DEFAULT_SETTINGS) values[k as SettingKey] = String(v);
  // Unchecked checkboxes are not sent.
  if (form.has("_checkbox_blog_public")) values.blog_public = form.get("blog_public") === "0" ? "0" : "1";
  await saveSettings(values);
  return { ok: true };
}

/** Quick Draft on the dashboard. */
export async function quickDraft(_prev: { ok?: boolean; error?: string; id?: string }, form: FormData): Promise<{ ok?: boolean; error?: string; id?: string }> {
  const me = await requireUser();
  if (!can(me.role, "edit_posts")) return { error: "Not allowed." };
  const { posts } = await import("@/db/schema");
  const title = String(form.get("title") ?? "").trim();
  const body = String(form.get("content") ?? "").trim();
  if (!title && !body) return { error: "Add a title or some content." };
  const slug =
    (title || "draft")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 60) +
    "-" +
    Date.now().toString(36);
  const [row] = await requireDb()
    .insert(posts)
    .values({ slug, title: title || "(no title)", description: "", categories: "foot-health", image: "/uploads/2026/07/best-running-shoes-for-flat-feet-thumbnail.jpg", body, status: "draft", authorId: me.id })
    .returning({ id: posts.id });
  revalidatePath("/admin/");
  return { ok: true, id: row.id };
}
