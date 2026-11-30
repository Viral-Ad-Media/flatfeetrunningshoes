import type { Metadata } from "next";
import { eq } from "drizzle-orm";
import { requireDb } from "@/db";
import { user as users } from "@/db/schema";
import { EditUserForm } from "@/components/admin/user-forms";
import { requireUser } from "@/lib/admin";

export const metadata: Metadata = { title: "Profile" };

export default async function Profile({ searchParams }: { searchParams: Promise<{ denied?: string }> }) {
  const me = await requireUser();
  const { denied } = await searchParams;
  const [u] = await requireDb().select().from(users).where(eq(users.id, me.id));
  return (
    <div className="wrap">
      <h1>Profile</h1>
      {denied && (
        <div className="notice notice-error">
          <p>Sorry, you are not allowed to access that page.</p>
        </div>
      )}
      <EditUserForm id={me.id} self canSetRole={false} user={{ name: u.name, email: u.email, role: me.role, bio: u.bio }} />
    </div>
  );
}
