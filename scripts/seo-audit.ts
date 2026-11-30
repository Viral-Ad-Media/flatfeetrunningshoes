/**
 * Rank Math style audit of every article in content/posts.
 *   npm run seo:audit            prints a score table
 *   npm run seo:audit -- --fails also lists the failed checks
 *   npm run seo:audit -- --strict exits with an error if any post is under 80
 */
import { readFilePosts } from "../src/lib/content";
import { DEFAULT_SETTINGS } from "../src/lib/settings";
import { parseKeywords } from "../src/lib/seo/analyzer";
import { scoreItem } from "../src/lib/seo/score";

const args = new Set(process.argv.slice(2));
const items = readFilePosts();
const vars = { title_separator: DEFAULT_SETTINGS.title_separator, blogname: DEFAULT_SETTINGS.blogname, blogdescription: DEFAULT_SETTINGS.blogdescription };
let low = 0;
const rows = items.map((p) => {
  const usedKeywords = items.filter((o) => o.slug !== p.slug).map((o) => parseKeywords(o.focusKeyword)[0] ?? "").filter(Boolean);
  const r = scoreItem(p, { template: DEFAULT_SETTINGS.post_title_template, vars, siteUrl: DEFAULT_SETTINGS.siteurl, usedKeywords });
  if (r.score < 80) low++;
  return { p, r };
});
rows.sort((a, b) => a.r.score - b.r.score);
for (const { p, r } of rows) {
  console.log(`${String(r.score).padStart(3)}  ${String(r.wordCount).padStart(5)}w  ${(r.primary || "(no focus keyword)").padEnd(42)} ${p.slug}`);
  if (args.has("--fails")) for (const t of r.tests.filter((t) => t.points < t.max)) console.log(`        - [${t.id}] ${t.message} (${t.points}/${t.max})`);
}
const avg = Math.round(rows.reduce((s, x) => s + x.r.score, 0) / Math.max(1, rows.length));
console.log(`\n${rows.length} posts, average ${avg}, ${low} under 80.`);
if (args.has("--strict") && low) process.exit(1);
