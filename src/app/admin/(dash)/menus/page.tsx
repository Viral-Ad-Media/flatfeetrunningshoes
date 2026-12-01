import type { Metadata } from "next";
import { eq } from "drizzle-orm";
import { requireDb } from "@/db";
import { pages, posts } from "@/db/schema";
import { MenusEditor } from "@/components/admin/menus-editor";
import { requireCap } from "@/lib/admin";
import { getCategories } from "@/lib/content";
import { getMenu } from "@/lib/settings";

export const metadata: Metadata = { title: "Menus" };

export default async function Menus() {
  await requireCap("manage_options");
  const db = requireDb();
  const [primary, footer, cats, pg, ps] = await Promise.all([
    getMenu("primary"),
    getMenu("footer"),
    getCategories(),
    db.select({ title: pages.title, slug: pages.slug }).from(pages).where(eq(pages.status, "published")),
    db.select({ title: posts.title, slug: posts.slug }).from(posts).where(eq(posts.status, "published")),
  ]);
  return (
    <div className="wrap">
      <h1>Menus</h1>
      <MenusEditor
        primary={primary}
        footer={footer}
        sources={[
          { title: "Pages", items: [{ label: "Home", href: "/" }, ...pg.map((p) => ({ label: p.title, href: `/${p.slug}/` }))] },
          { title: "Posts", items: ps.map((p) => ({ label: p.title, href: `/${p.slug}/` })) },
          { title: "Categories", items: cats.map((c) => ({ label: c.title, href: `/${c.path}/` })) },
        ]}
      />
    </div>
  );
}
