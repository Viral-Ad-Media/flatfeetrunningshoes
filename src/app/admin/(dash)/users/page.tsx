import type { Metadata } from "next";
import Link from "next/link";
import { asc } from "drizzle-orm";
import { requireDb } from "@/db";
import { posts, user as users } from "@/db/schema";
import { UsersTable } from "@/components/admin/user-forms";
import { requireCap } from "@/lib/admin";
import { isAdminEmail } from "@/lib/auth";
import { asRole, ROLE_LABELS, ROLES } from "@/lib/roles";

export const metadata: Metadata = { title: "Users" };

export default async function Users({ searchParams }: { searchParams: Promise<{ role?: string }> }) {
  const me = await requireCap("list_users");
  const { role } = await searchParams;
  const db = requireDb();
  const [list, p] = await Promise.all([db.select().from(users).orderBy(asc(users.name)), db.select({ a: posts.authorId }).from(posts)]);
  const rows = list.map((u) => ({
    id: u.id,
    name: u.name,
    email: u.email,
    role: isAdminEmail(u.email) ? "administrator" : asRole(u.role),
    posts: p.filter((x) => x.a === u.id).length,
    locked: isAdminEmail(u.email),
  }));
  const shown = role ? rows.filter((r) => r.role === role) : rows;
  return (
    <div className="wrap">
      <h1 className="wp-heading-inline">Users</h1>
      <Link href="/admin/users/new/" className="page-title-action">Add New User</Link>
      <hr className="wp-header-end" />
      <ul className="subsubsub">
        <li>
          <Link href="/admin/users/" className={!role ? "current" : ""}>All <span className="count">({rows.length})</span></Link>
        </li>
        {ROLES.filter((r) => rows.some((x) => x.role === r)).map((r) => (
          <li key={r}>
            <Link href={`/admin/users/?role=${r}`} className={role === r ? "current" : ""}>
              {ROLE_LABELS[r]} <span className="count">({rows.filter((x) => x.role === r).length})</span>
            </Link>
          </li>
        ))}
      </ul>
      <div style={{ clear: "both" }} />
      <UsersTable rows={shown} me={me.id} />
    </div>
  );
}
