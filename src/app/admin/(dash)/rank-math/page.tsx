import type { Metadata } from "next";
import Link from "next/link";
import { desc, ne } from "drizzle-orm";
import { requireDb } from "@/db";
import { pages, posts } from "@/db/schema";
import { ScoreBadge } from "@/components/admin/rank-math-panel";
import { requireCap } from "@/lib/admin";
import { parseKeywords } from "@/lib/seo/analyzer";
import { scoreItem } from "@/lib/seo/score";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = { title: "Rank Math SEO" };

export default async function RankMath() {
  await requireCap("edit_posts");
  const db = requireDb();
  const settings = await getSettings();
  const [p, g] = await Promise.all([
    db.select().from(posts).where(ne(posts.status, "trash")).orderBy(desc(posts.publishedAt)),
    db.select().from(pages).where(ne(pages.status, "trash")),
  ]);
  const items = [...p.map((x) => ({ ...x, kind: "post" as const, imageAlt: x.imageAlt })), ...g.map((x) => ({ ...x, kind: "page" as const, imageAlt: "" }))];
  const primaries = items.map((i) => parseKeywords(i.focusKeyword)[0]?.toLowerCase()).filter(Boolean);
  // Re-run the analysis live so the table always matches the editor.
  const rows = items.map((i) => {
    const used = primaries.filter((k, idx) => idx !== items.indexOf(i));
    const r = scoreItem(i, { template: settings.post_title_template, vars: settings, siteUrl: settings.siteurl, usedKeywords: used });
    const fails = r.tests.filter((t) => t.status !== "pass").map((t) => t.message);
    return { i, r, fails, hasKw: parseKeywords(i.focusKeyword).length > 0 };
  });
  const scored = rows.filter((x) => x.hasKw);
  const avg = scored.length ? Math.round(scored.reduce((n, x) => n + x.r.score, 0) / scored.length) : 0;
  return (
    <div className="wrap">
      <h1>Rank Math SEO › Dashboard</h1>
      <div style={{ display: "flex", gap: 12, margin: "12px 0", flexWrap: "wrap" }}>
        {[
          ["Average score", avg],
          ["Good (80+)", scored.filter((x) => x.r.score >= 80).length],
          ["Needs work (50-79)", scored.filter((x) => x.r.score >= 50 && x.r.score < 80).length],
          ["Poor (<50)", scored.filter((x) => x.r.score < 50).length],
          ["No focus keyword", rows.length - scored.length],
        ].map(([l, n]) => (
          <div key={String(l)} className="postbox" style={{ padding: "12px 18px", margin: 0, minWidth: 150 }}>
            <div className="description">{l}</div>
            <div style={{ fontSize: 26, fontWeight: 600 }}>{n}</div>
          </div>
        ))}
      </div>
      <table className="wp-list-table widefat fixed striped">
        <thead>
          <tr>
            <th style={{ width: "30%" }}>Title</th>
            <th>Focus Keyword</th>
            <th style={{ width: 110 }}>Score</th>
            <th style={{ width: 80 }}>Words</th>
            <th>To improve</th>
          </tr>
        </thead>
        <tbody>
          {rows
            .sort((a, b) => a.r.score - b.r.score)
            .map(({ i, r, fails, hasKw }) => (
              <tr key={i.kind + i.id}>
                <td>
                  <Link className="row-title" href={`/admin/${i.kind}s/${i.id}/#rank-math-metabox`}>
                    {i.title}
                  </Link>
                  <div className="description">{i.kind === "page" ? "Page" : "Post"} · /{i.slug}/</div>
                </td>
                <td>{parseKeywords(i.focusKeyword).join(", ") || <em>not set</em>}</td>
                <td>
                  <ScoreBadge score={hasKw ? r.score : null} />
                </td>
                <td>{r.wordCount}</td>
                <td style={{ fontSize: 12 }}>{fails.length ? fails.slice(0, 3).join(" · ") + (fails.length > 3 ? ` (+${fails.length - 3} more)` : "") : "All checks passed"}</td>
              </tr>
            ))}
        </tbody>
      </table>
    </div>
  );
}
