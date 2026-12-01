import type { Metadata } from "next";
import Link from "next/link";
import { desc, ne } from "drizzle-orm";
import { requireDb } from "@/db";
import { media, pages, posts, products, user as users } from "@/db/schema";
import { QuickDraft } from "@/components/admin/quick-draft";
import { ScoreBadge } from "@/components/admin/rank-math-panel";
import { requireUser } from "@/lib/admin";
import { can } from "@/lib/roles";
import { parseKeywords } from "@/lib/seo/analyzer";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = { title: "Dashboard" };

function Box({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="postbox">
      <div className="postbox-header">
        <h2>{title}</h2>
      </div>
      <div className="inside">{children}</div>
    </div>
  );
}

export default async function Dashboard() {
  const me = await requireUser();
  const db = requireDb();
  const settings = await getSettings();
  const [allPosts, allPages, mediaCount, productCount, userCount] = await Promise.all([
    db.select({ id: posts.id, title: posts.title, slug: posts.slug, status: posts.status, publishedAt: posts.publishedAt, updatedAt: posts.updatedAt, score: posts.seoScore, kw: posts.focusKeyword }).from(posts).where(ne(posts.status, "trash")).orderBy(desc(posts.publishedAt)),
    db.select({ id: pages.id, status: pages.status }).from(pages).where(ne(pages.status, "trash")),
    db.$count(media),
    db.$count(products),
    db.$count(users),
  ]);
  const published = allPosts.filter((p) => p.status === "published");
  const drafts = allPosts.filter((p) => p.status !== "published").slice(0, 5);
  const scored = allPosts.filter((p) => parseKeywords(p.kw).length);
  const avg = scored.length ? Math.round(scored.reduce((n, p) => n + p.score, 0) / scored.length) : 0;
  const bands = { good: scored.filter((p) => p.score >= 80).length, ok: scored.filter((p) => p.score >= 50 && p.score < 80).length, bad: scored.filter((p) => p.score < 50).length };
  const lowest = [...scored].sort((a, b) => a.score - b.score).slice(0, 5);
  const fmt = (d: Date) => d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

  return (
    <div className="wrap">
      <h1>Dashboard</h1>
      <div className="welcome-panel">
        <h2>Welcome to your site admin!</h2>
        <p style={{ margin: 0, color: "#c3c4c7" }}>Everything you need to run {settings.blogname}, laid out the way WordPress does it.</p>
        <div className="welcome-panel-columns">
          <div>
            <h3>Author rich content</h3>
            <p>
              <Link href="/admin/posts/new/">Write your first blog post</Link> with galleries, buttons, columns and affiliate products.
            </p>
          </div>
          <div>
            <h3>Rank higher</h3>
            <p>
              Every post gets a live Rank Math score. <Link href="/admin/rank-math/">See your SEO overview</Link>.
            </p>
          </div>
          <div>
            <h3>Customize your site</h3>
            <p>
              Edit <Link href="/admin/menus/">menus</Link>, <Link href="/admin/widgets/">widgets</Link> and <Link href="/admin/settings/general/">settings</Link>.
            </p>
          </div>
        </div>
      </div>
      <div id="dashboard-widgets">
        <div>
          <Box title="At a Glance">
            <ul className="glance" style={{ listStyle: "none", padding: 0, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
              <li>
                <Link href="/admin/posts/">{published.length} Posts</Link>
              </li>
              <li>
                <Link href="/admin/pages/">{allPages.length} Pages</Link>
              </li>
              <li>
                <Link href="/admin/media/">{mediaCount} Media items</Link>
              </li>
              <li>
                <Link href="/admin/products/">{productCount} Affiliate products</Link>
              </li>
              {can(me.role, "list_users") && (
                <li>
                  <Link href="/admin/users/">{userCount} Users</Link>
                </li>
              )}
            </ul>
            <p className="description" style={{ marginTop: 12 }}>
              Search engines: {settings.blog_public === "0" ? <b style={{ color: "#d63638" }}>Discouraged</b> : "Allowed"}
            </p>
          </Box>
          <Box title="Activity">
            <h3 style={{ fontSize: 13, color: "#646970", margin: "0 0 6px" }}>Recently Published</h3>
            <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>
              {published.slice(0, 6).map((p) => (
                <li key={p.id} style={{ display: "grid", gridTemplateColumns: "110px 1fr", gap: 8, padding: "3px 0" }}>
                  <span style={{ color: "#646970" }}>{fmt(p.publishedAt)}</span>
                  <Link href={`/admin/posts/${p.id}/`}>{p.title}</Link>
                </li>
              ))}
            </ul>
          </Box>
        </div>
        <div>
          <Box title="Rank Math Overview">
            <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
              <div className="rm-dial" style={{ background: `conic-gradient(${avg >= 80 ? "#10ac84" : avg >= 50 ? "#ff9f43" : "#ee5253"} ${avg * 3.6}deg, #e5e5e5 0)` }}>
                <span>{avg}</span>
              </div>
              <div>
                <b>Average SEO score</b> across {scored.length} posts
                <div style={{ display: "flex", gap: 8, marginTop: 6 }}>
                  <span className="rank-math-score good">{bands.good} Good</span>
                  <span className="rank-math-score ok">{bands.ok} OK</span>
                  <span className="rank-math-score bad">{bands.bad} Poor</span>
                </div>
              </div>
            </div>
            {lowest.length > 0 && (
              <>
                <h3 style={{ fontSize: 13, color: "#646970", margin: "14px 0 6px" }}>Needs attention</h3>
                <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>
                  {lowest.map((p) => (
                    <li key={p.id} style={{ display: "flex", justifyContent: "space-between", gap: 8, padding: "3px 0" }}>
                      <Link href={`/admin/posts/${p.id}/`}>{p.title}</Link>
                      <ScoreBadge score={p.score} />
                    </li>
                  ))}
                </ul>
              </>
            )}
          </Box>
          {can(me.role, "edit_posts") && (
            <Box title="Quick Draft">
              <QuickDraft />
              {drafts.length > 0 && (
                <>
                  <h3 style={{ fontSize: 13, color: "#646970", margin: "8px 0 6px" }}>Your Recent Drafts</h3>
                  <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>
                    {drafts.map((p) => (
                      <li key={p.id} style={{ padding: "3px 0" }}>
                        <Link href={`/admin/posts/${p.id}/`}>{p.title}</Link> <span style={{ color: "#646970" }}>{fmt(p.updatedAt)}</span>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </Box>
          )}
        </div>
      </div>
    </div>
  );
}
