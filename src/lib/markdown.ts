import { expandBlocks } from "./blocks";
import { Marked } from "marked";

const marked = new Marked({ gfm: true });

marked.use({
  renderer: {
    image({ href, title, text }) {
      const t = title ? ` title="${title}"` : "";
      return `<img src="${href}" alt="${text}"${t} loading="lazy" decoding="async" />`;
    },
  },
});

/** Renders trusted Markdown (our own articles and admin edits) to HTML. */
export function renderMarkdown(md: string) {
  return marked.parse(md, { async: false }) as string;
}

/** h2 headings for the table of contents. */
export function headings(md: string) {
  return [...md.matchAll(/^## (.+)$/gm)].map((m) => ({ text: m[1], id: slugify(m[1]) }));
}

export function slugify(s: string) {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-");
}

/** Adds ids to h2s so the table of contents can link to them. */
export function withHeadingIds(html: string) {
  return html.replace(/<h2>(.*?)<\/h2>/g, (_, inner: string) => {
    const text = inner.replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&#39;/g, "'");
    return `<h2 id="${slugify(text)}">${inner}</h2>`;
  });
}

/** Wraps the closing "The bottom line" section so it can be styled as a summary box. */
export function withSummaryBox(html: string) {
  return html.replace(
    /(<h2 id="the-bottom-line">[\s\S]*?)(?=<h2 |$)/,
    (section) => `<section class="bottom-line">${section}</section>`,
  );
}

export type BodySegment =
  | { kind: "html"; html: string }
  | { kind: "product-ref"; id: string }
  | { kind: "product-inline"; json: string };

const PRODUCT_TOKEN = /^\[product id="([^"\n]+)"\][ \t]*$|^```product[ \t]*\n([\s\S]*?)\n```[ \t]*$/gm;

/**
 * Splits an article into rendered HTML chunks and affiliate product slots.
 * Product shortcodes must sit on their own line.
 */
export function splitBody(md: string): BodySegment[] {
  const out: BodySegment[] = [];
  let last = 0;
  const pushHtml = (chunk: string) => {
    if (chunk.trim()) out.push({ kind: "html", html: expandBlocks(withHeadingIds(renderMarkdown(chunk))) });
  };
  for (const m of md.matchAll(PRODUCT_TOKEN)) {
    pushHtml(md.slice(last, m.index));
    if (m[1]) out.push({ kind: "product-ref", id: m[1].trim() });
    else out.push({ kind: "product-inline", json: m[2] });
    last = m.index! + m[0].length;
  }
  pushHtml(md.slice(last));
  return out;
}
