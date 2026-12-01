import type { Metadata } from "next";
import { eq } from "drizzle-orm";
import { notFound, redirect } from "next/navigation";
import { requireDb } from "@/db";
import { user as users } from "@/db/schema";
import { EditUserForm } from "@/components/admin/user-forms";
import { requireCap } from "@/lib/admin";
import { isAdminEmail } from "@/lib/auth";
import { asRole } from "@/lib/roles";

export const metadata: Metadata = { title: "Edit User" };

export default async function EditUser({ params }: { params: Promise<{ id: string }> }) {
  const me = await requireCap("list_users");
  const { id } = await params;
  if (id === me.id) redirect("/admin/profile/");
  const [u] = await requireDb().select().from(users).where(eq(users.id, id));
  if (!u) notFound();
  return (
    <div className="wrap">
      <h1>Edit User {u.name}</h1>
      <EditUserForm id={u.id} self={false} canSetRole={!isAdminEmail(u.email)} user={{ name: u.name, email: u.email, role: asRole(u.role), bio: u.bio }} />
    </div>
  );
}
