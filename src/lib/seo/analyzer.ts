/**
 * Rank Math style on-page SEO analysis.
 *
 * Mirrors the tests in Rank Math's content analyzer (Basic SEO, Additional,
 * Title Readability and Content Readability) and turns them into a 0-100 score.
 * It is a pure function so the post editor can run it live in the browser and
 * the audit script can run it on every article.
 */
import { NEGATIVE_WORDS, POSITIVE_WORDS, POWER_WORDS, STOP_WORDS } from "./words";

export type SeoGroup = "basic" | "additional" | "title" | "content";
export type SeoStatus = "pass" | "warn" | "fail";

export type SeoTest = {
  id: string;
  group: SeoGroup;
  status: SeoStatus;
  message: string;
  points: number;
  max: number;
};

export type SeoInput = {
  /** Focus keywords; the first one is the primary keyword. */
  keywords: string[];
  /** SEO title as it will appear in search results. */
  seoTitle: string;
  /** Meta description as it will appear in search results. */
  seoDescription: string;
  slug: string;
  /** Article body rendered to HTML. */
  html: string;
  featuredImageAlt?: string;
  /** Hostname of the site, used to tell internal from external links. */
  siteHost: string;
  /** Primary focus keywords already used by other posts and pages. */
  usedKeywords?: string[];
};

export type SeoResult = {
  score: number;
  primary: string;
  wordCount: number;
  density: number;
  keywordCount: number;
  tests: SeoTest[];
  secondary: { keyword: string; inContent: boolean; inSubheading: boolean; count: number }[];
};

export const GROUP_LABELS: Record<SeoGroup, string> = {
  basic: "Basic SEO",
  additional: "Additional",
  title: "Title Readability",
  content: "Content Readability",
};

/* ---------- text helpers ---------- */

const decode = (s: string) =>
  s
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&rsquo;|&lsquo;/gi, "'")
    .replace(/&ldquo;|&rdquo;/gi, '"')
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">");

export const stripHtml = (html: string) =>
  decode(html.replace(/<(script|style)[\s\S]*?<\/\1>/gi, " ").replace(/<[^>]+>/g, " "))
    .replace(/\s+/g, " ")
    .trim();

export const countWords = (text: string) => (text.match(/[a-z0-9]+(?:['’-][a-z0-9]+)*/gi) ?? []).length;

/** Lowercase, straight quotes, single spaces, punctuation turned into spaces. */
const norm = (s: string) =>
  ` ${s
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/[^a-z0-9'\s-]/g, " ")
    .replace(/-/g, " ")
    .replace(/\s+/g, " ")
    .trim()} `;

export function containsKeyword(text: string, keyword: string) {
  const k = norm(keyword).trim();
  return !!k && norm(text).includes(` ${k} `);
}

export function countKeyword(text: string, keyword: string) {
  const k = norm(keyword).trim();
  if (!k) return 0;
  const hay = norm(text);
  let n = 0;
  let i = hay.indexOf(` ${k} `);
  while (i !== -1) {
    n++;
    i = hay.indexOf(` ${k} `, i + k.length + 1);
  }
  return n;
}

const slugWords = (s: string) => norm(s).trim().split(" ").filter(Boolean);

function keywordInSlug(slug: string, keyword: string) {
  const kw = slugWords(keyword).join("-");
  if (slug.includes(kw)) return true;
  const parts = new Set(slug.split("-"));
  const meaningful = slugWords(keyword).filter((w) => !STOP_WORDS.has(w));
  return meaningful.length > 0 && meaningful.every((w) => parts.has(w));
}

export function parseKeywords(raw: string) {
  const seen = new Set<string>();
  return raw
    .split(",")
    .map((k) => k.trim())
    .filter((k) => {
      const key = k.toLowerCase();
      if (!k || seen.has(key)) return false;
      seen.add(key);
      return true;
    });
}

/* ---------- analysis ---------- */

export function analyzeSeo(input: SeoInput): SeoResult {
  const keywords = input.keywords.map((k) => k.trim()).filter(Boolean);
  const primary = keywords[0] ?? "";
  const html = input.html;
  const text = stripHtml(html);
  const wordCount = countWords(text);
  const tests: SeoTest[] = [];

  const add = (id: string, group: SeoGroup, max: number, ratio: number, message: string) => {
    const r = Math.max(0, Math.min(1, ratio));
    tests.push({ id, group, max, points: Math.round(max * r * 10) / 10, status: r >= 1 ? "pass" : r > 0 ? "warn" : "fail", message });
  };

  const headings = [...html.matchAll(/<h([2-4])\b[^>]*>([\s\S]*?)<\/h\1>/gi)].map((m) => ({
    level: Number(m[1]),
    text: stripHtml(m[2]),
  }));
  const paragraphs = [...html.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/gi)].map((m) => countWords(stripHtml(m[1])));
  const images = [...html.matchAll(/<img\b[^>]*>/gi)].map((m) => m[0]);
  const videos = (html.match(/<(video|iframe)\b/gi) ?? []).length;
  const alts = images.map((t) => decode(t.match(/\balt=["']([^"']*)["']/i)?.[1] ?? ""));
  if (input.featuredImageAlt) alts.push(input.featuredImageAlt);

  const host = input.siteHost.replace(/^www\./, "").toLowerCase();
  const links = [...html.matchAll(/<a\b([^>]*?)href=["']([^"']+)["']([^>]*)>/gi)].map((m) => {
    const href = m[2];
    const rel = `${m[1]} ${m[3]}`.match(/\brel=["']([^"']*)["']/i)?.[1]?.toLowerCase() ?? "";
    let external = false;
    if (/^https?:\/\//i.test(href)) {
      try {
        external = new URL(href).hostname.replace(/^www\./, "").toLowerCase() !== host;
      } catch {
        external = true;
      }
    }
    return { href, external, dofollow: !/nofollow|sponsored|ugc/.test(rel) };
  });

  const noKw = "Set a Focus Keyword for this content.";

  /* Basic SEO */
  if (!primary) {
    add("keywordInTitle", "basic", 10, 0, noKw);
    add("keywordInMetaDescription", "basic", 5, 0, noKw);
    add("keywordInPermalink", "basic", 5, 0, noKw);
    add("keywordIn10Percent", "basic", 5, 0, noKw);
    add("keywordInContent", "basic", 5, 0, noKw);
  } else {
    const inTitle = containsKeyword(input.seoTitle, primary);
    add("keywordInTitle", "basic", 10, inTitle ? 1 : 0,
      inTitle ? "Hurray! You're using Focus Keyword in the SEO Title." : "Add Focus Keyword to the SEO title.");
    const inDesc = containsKeyword(input.seoDescription, primary);
    add("keywordInMetaDescription", "basic", 5, inDesc ? 1 : 0,
      inDesc ? "Focus Keyword used inside SEO Meta Description." : "Add Focus Keyword to your SEO Meta Description.");
    const inUrl = keywordInSlug(input.slug, primary);
    add("keywordInPermalink", "basic", 5, inUrl ? 1 : 0,
      inUrl ? "Focus Keyword used in the URL." : "Use Focus Keyword in the URL.");
    const words = text.split(" ");
    const first = words.slice(0, Math.max(50, Math.ceil(words.length * 0.1))).join(" ");
    const inIntro = containsKeyword(first, primary);
    add("keywordIn10Percent", "basic", 5, inIntro ? 1 : 0,
      inIntro ? "Focus Keyword appears in the first 10% of the content." : "Use Focus Keyword at the beginning of your content.");
    const inContent = containsKeyword(text, primary);
    add("keywordInContent", "basic", 5, inContent ? 1 : 0,
      inContent ? "Focus Keyword found in the content." : "Focus Keyword doesn't appear in the content.");
  }
  const lengthRatio = wordCount >= 2500 ? 1 : wordCount >= 2000 ? 0.8 : wordCount >= 1500 ? 0.6 : wordCount >= 1000 ? 0.4 : wordCount >= 600 ? 0.2 : 0;
  add("lengthContent", "basic", 10, lengthRatio,
    lengthRatio >= 1
      ? `Content is ${wordCount} words long. Good job!`
      : `Content is ${wordCount} words long. Consider using at least 2500 words.`);

  /* Additional */
  let keywordCount = 0;
  let density = 0;
  if (!primary) {
    add("keywordInSubheadings", "additional", 5, 0, noKw);
    add("keywordInImageAlt", "additional", 5, 0, noKw);
    add("keywordDensity", "additional", 7, 0, noKw);
  } else {
    const inSub = headings.some((h) => containsKeyword(h.text, primary));
    add("keywordInSubheadings", "additional", 5, inSub ? 1 : 0,
      inSub ? "Focus Keyword found in the subheading(s)." : "Use Focus Keyword in subheading(s) like H2, H3, H4, etc.");
    const inAlt = alts.some((a) => containsKeyword(a, primary));
    add("keywordInImageAlt", "additional", 5, inAlt ? 1 : 0,
      inAlt ? "Focus Keyword found in image alt attribute(s)." : "Add an image with your Focus Keyword as alt text.");
    keywordCount = keywords.reduce((n, k) => n + countKeyword(text, k), 0);
    density = wordCount ? Math.round((keywordCount / wordCount) * 10000) / 100 : 0;
    const r = density > 2.5 ? 0 : density >= 1 ? 1 : density >= 0.75 ? 2 / 3 : density >= 0.5 ? 1 / 3 : 0;
    add("keywordDensity", "additional", 7, r,
      density > 2.5
        ? `Keyword Density is ${density}, which is high. The Focus Keyword and combination appears ${keywordCount} times.`
        : r >= 1
          ? `Keyword Density is ${density}. The Focus Keyword and combination appears ${keywordCount} times.`
          : `Keyword Density is ${density}, which is low. The Focus Keyword and combination appears ${keywordCount} times. Aim for around 1%.`);
  }
  const urlLen = input.slug.length + 2;
  add("lengthPermalink", "additional", 3, urlLen <= 75 ? 1 : 0,
    urlLen <= 75 ? `URL is ${urlLen} characters long. Kudos!` : `URL is ${urlLen} characters long. Consider shortening it.`);
  const externals = links.filter((l) => l.external);
  add("linksHasExternals", "additional", 4, externals.length ? 1 : 0,
    externals.length ? "You're linking to external resources." : "Link out to external resources.");
  const dofollow = externals.some((l) => l.dofollow);
  add("linksNotAllExternals", "additional", 2, dofollow ? 1 : 0,
    dofollow ? "At least one external link with DoFollow found in your content." : "Add DoFollow links pointing to external resources.");
  const internals = links.filter((l) => !l.external && !l.href.startsWith("#") && !/^mailto:|^tel:/i.test(l.href));
  add("linksHasInternal", "additional", 5, internals.length ? 1 : 0,
    internals.length ? "You are linking to other resources on your website which is great." : "Add internal links in your content.");
  const used = (input.usedKeywords ?? []).map((k) => k.trim().toLowerCase());
  const unique = !!primary && !used.includes(primary.toLowerCase());
  add("keywordNotUsed", "additional", 3, unique ? 1 : 0,
    !primary ? noKw : unique ? "You haven't used this Focus Keyword before." : "You've used this Focus Keyword before on another post.");
  const tLen = input.seoTitle.trim().length;
  add("titleLength", "additional", 3, tLen > 0 && tLen <= 60 ? 1 : tLen <= 70 ? 0.5 : 0,
    tLen > 0 && tLen <= 60 ? `SEO title is ${tLen} characters. Nice.` : `SEO title is ${tLen} characters. Keep it under 60.`);
  const dLen = input.seoDescription.trim().length;
  add("descriptionLength", "additional", 3, dLen >= 120 && dLen <= 160 ? 1 : dLen >= 80 && dLen <= 170 ? 0.5 : 0,
    dLen >= 120 && dLen <= 160 ? `Meta description is ${dLen} characters. Nice.` : `Meta description is ${dLen} characters. Aim for 120 to 160.`);

  /* Title readability */
  const titleWords = slugWords(input.seoTitle);
  if (primary) {
    const idx = norm(input.seoTitle).indexOf(norm(primary).trim());
    const early = idx >= 0 && idx <= norm(input.seoTitle).length / 2;
    add("titleStartWithKeyword", "title", 3, early ? 1 : 0,
      early ? "Focus Keyword used at the beginning of SEO title." : "Use the Focus Keyword near the beginning of SEO title.");
  } else {
    add("titleStartWithKeyword", "title", 3, 0, noKw);
  }
  const sentiment = titleWords.some((w) => POSITIVE_WORDS.has(w) || NEGATIVE_WORDS.has(w));
  add("titleSentiment", "title", 2, sentiment ? 1 : 0,
    sentiment ? "Your title has a positive or a negative sentiment." : "Your title doesn't contain a positive or a negative sentiment word.");
  const power = titleWords.some((w) => POWER_WORDS.has(w));
  add("titleHasPowerWords", "title", 2, power ? 1 : 0,
    power ? "Your title contains a power word." : "Your title doesn't contain a power word. Add at least one.");
  const number = /\d/.test(input.seoTitle);
  add("titleHasNumber", "title", 2, number ? 1 : 0,
    number ? "You are using a number in your SEO title." : "You haven't used a number in your title. Consider using one.");

  /* Content readability */
  const toc = headings.filter((h) => h.level === 2).length >= 3;
  add("contentHasTOC", "content", 3, toc ? 1 : 0,
    toc ? "A Table of Contents is generated for this article." : "Add at least three H2 sections so a Table of Contents is generated.");
  const longest = paragraphs.length ? Math.max(...paragraphs) : 0;
  add("contentHasShortParagraphs", "content", 3, longest <= 120 ? 1 : 0,
    longest <= 120 ? "You are using short paragraphs." : `At least one paragraph is long (${longest} words). Consider using short paragraphs.`);
  const assets = images.length + videos;
  add("contentHasAssets", "content", 5, assets >= 4 ? 1 : assets / 4,
    assets ? `Your content contains ${assets} image(s) and/or video(s).` : "Add a few images and/or videos to make your content appealing.");

  const max = tests.reduce((n, t) => n + t.max, 0);
  const got = tests.reduce((n, t) => n + t.points, 0);

  const secondary = keywords.slice(1).map((k) => ({
    keyword: k,
    inContent: containsKeyword(text, k),
    inSubheading: headings.some((h) => containsKeyword(h.text, k)),
    count: countKeyword(text, k),
  }));

  return { score: Math.round((got / max) * 100), primary, wordCount, density, keywordCount, tests, secondary };
}

export function scoreLabel(score: number) {
  return score >= 80 ? "good" : score >= 50 ? "ok" : "bad";
}
