import "server-only";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { getAuth, isAdminEmail } from "./auth";
import { asRole, can, type Cap, type Role } from "./roles";

export type AdminUser = { id: string; name: string; email: string; role: Role; image?: string | null };

/** The signed-in user, or a redirect to the login screen. */
export async function requireUser(): Promise<AdminUser> {
  if (!db) redirect("/admin/sign-in/?setup=1");
  const session = await getAuth().api.getSession({ headers: await headers() });
  if (!session) redirect("/admin/sign-in/");
  const u = session.user as typeof session.user & { role?: string };
  const role = isAdminEmail(u.email) ? "administrator" : asRole(u.role);
  return { id: u.id, name: u.name, email: u.email, role, image: u.image };
}

/** Like WordPress' current_user_can(): sends users without the capability back to their profile. */
export async function requireCap(cap: Cap): Promise<AdminUser> {
  const user = await requireUser();
  if (!can(user.role, cap)) redirect(cap === "read" ? "/admin/sign-in/" : "/admin/profile/?denied=1");
  return user;
}

/** Back-compat for older pages: any user who can edit posts. */
export const requireAdmin = () => requireCap("edit_posts");
