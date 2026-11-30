import type { Metadata } from "next";
import Link from "next/link";
import { desc } from "drizzle-orm";
import { requireDb } from "@/db";
import { posts, products } from "@/db/schema";
import { requireCap } from "@/lib/admin";

export const metadata: Metadata = { title: "Affiliate Products" };

export default async function Products() {
  await requireCap("manage_products");
  const db = requireDb();
  const [rows, bodies] = await Promise.all([db.select().from(products).orderBy(desc(products.updatedAt)), db.select({ body: posts.body }).from(posts)]);
  const used = (id: string) => bodies.filter((b) => b.body.includes(id)).length;
  return (
    <div className="wrap">
      <h1 className="wp-heading-inline">Affiliate Products</h1>
      <Link href="/admin/products/new/" className="page-title-action">
        Add New Product
      </Link>
      <hr className="wp-header-end" />
      <p className="description">Products are reusable: insert one into any post with the Affiliate Product button, and edits here update every post that shows it.</p>
      <table className="wp-list-table widefat fixed striped" style={{ marginTop: 12 }}>
        <thead>
          <tr>
            <th style={{ width: 80 }}>Image</th>
            <th>Name</th>
            <th>Price</th>
            <th>Link</th>
            <th style={{ width: 90 }}>Used in</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id}>
              <td>
                {r.image && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={r.image} alt="" style={{ width: 60, height: 60, objectFit: "contain" }} />
                )}
              </td>
              <td>
                <Link className="row-title" href={`/admin/products/${r.id}/`}>
                  {r.name}
                </Link>
                {r.badge && <span className="post-state"> — {r.badge}</span>}
                <div className="row-actions">
                  <span>
                    <Link href={`/admin/products/${r.id}/`}>Edit</Link>
                  </span>
                </div>
              </td>
              <td>{r.price || "—"}</td>
              <td style={{ wordBreak: "break-all" }}>
                <a href={r.url} target="_blank" rel="noopener">
                  {r.url.replace(/^https?:\/\//, "").slice(0, 50)}
                </a>
              </td>
              <td>{used(r.id)} posts</td>
            </tr>
          ))}
          {!rows.length && (
            <tr className="no-items">
              <td colSpan={5}>
                No products yet. <Link href="/admin/products/new/">Add your first affiliate product</Link>.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
