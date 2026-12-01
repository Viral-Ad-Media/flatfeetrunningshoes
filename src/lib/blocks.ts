/**
 * Content blocks for the classic editor, written as shortcodes in the Markdown
 * body and expanded after the Markdown is rendered to HTML:
 *
 *   [gallery images="/uploads/a.jpg|Alt text,/uploads/b.jpg|Alt" columns="3"]
 *   [button url="/insoles-for-flat-feet/" style="primary"]Shop insoles[/button]
 *   [columns] ...first column... [col] ...second column... [/columns]
 *   [youtube id="dQw4w9WgXcQ"]   [vimeo id="76979871"]
 *
 * Each opening/closing tag of [columns] and the gallery/embed tags go on their
 * own line with a blank line around them. [product id="..."] blocks are
 * rendered by the article template (see src/lib/affiliate.ts).
 * Inline styles keep the output independent of the site stylesheet.
 */

const decodeAttr = (s: string) => s.replace(/&quot;|&#34;|”|“/g, '"').replace(/&amp;/g, "&").replace(/&#39;/g, "'");
const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export function parseAttrs(raw: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const m of decodeAttr(raw).matchAll(/([a-z_-]+)="([^"]*)"/gi)) out[m[1].toLowerCase()] = m[2];
  return out;
}

const safeUrl = (u: string) => (/^(https?:\/\/|\/)/i.test(u.trim()) ? u.trim() : "#");

function gallery(a: Record<string, string>) {
  const cols = Math.min(6, Math.max(1, Number(a.columns) || 3));
  const items = (a.images ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .map((s) => {
      const [src, alt = ""] = s.split("|");
      return `<figure style="margin:0"><img src="${esc(safeUrl(src))}" alt="${esc(alt)}" loading="lazy" decoding="async" style="width:100%;height:100%;aspect-ratio:1/1;object-fit:cover;border-radius:0.75rem;margin:0;max-height:none" /></figure>`;
    })
    .join("");
  return `<div class="wp-block-gallery" style="display:grid;gap:0.75rem;grid-template-columns:repeat(${cols},minmax(0,1fr));margin:1.5em 0">${items}</div>`;
}

function button(a: Record<string, string>, label: string) {
  const outline = a.style === "outline";
  const external = /^https?:\/\//i.test(a.url ?? "");
  const rel = external ? ` rel="${a.sponsored === "true" ? "sponsored nofollow noopener" : "noopener"}" target="_blank"` : "";
  const style = outline
    ? "border:2px solid #123a63;color:#123a63;background:transparent"
    : `background:${a.color && /^#[0-9a-f]{3,8}$/i.test(a.color) ? a.color : "#e5482d"};color:#fff;border:2px solid transparent`;
  const align = a.align === "center" ? "center" : a.align === "right" ? "right" : "left";
  return `<span class="wp-block-button" style="display:block;text-align:${align};margin:1em 0"><a href="${esc(safeUrl(a.url ?? "#"))}"${rel} style="display:inline-block;${style};padding:0.7em 1.6em;border-radius:999px;font-weight:600;text-decoration:none">${label}</a></span>`;
}

function embed(provider: "youtube" | "vimeo", id: string) {
  const clean = id.replace(/[^a-zA-Z0-9_-]/g, "");
  if (!clean) return "";
  const src = provider === "youtube" ? `https://www.youtube-nocookie.com/embed/${clean}` : `https://player.vimeo.com/video/${clean}`;
  return `<div class="wp-block-embed" style="position:relative;aspect-ratio:16/9;margin:1.5em 0"><iframe src="${src}" title="${provider === "youtube" ? "YouTube" : "Vimeo"} video" loading="lazy" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowfullscreen style="position:absolute;inset:0;width:100%;height:100%;border:0;border-radius:0.75rem"></iframe></div>`;
}

const P = (inner: string) => new RegExp(`<p>\\s*${inner}\\s*</p>`, "gi");

export function expandBlocks(html: string): string {
  return html
    .replace(P(`\\[gallery([^\\]]*)\\]`), (_, a: string) => gallery(parseAttrs(a)))
    .replace(P(`\\[(youtube|vimeo)([^\\]]*)\\]`), (_, p: "youtube" | "vimeo", a: string) => embed(p, parseAttrs(a).id ?? ""))
    .replace(P(`\\[columns([^\\]]*)\\]`), (_, a: string) => {
      const gap = parseAttrs(a).gap ?? "1.5rem";
      return `<div class="wp-block-columns" style="display:grid;gap:${esc(gap)};grid-template-columns:repeat(auto-fit,minmax(14rem,1fr));margin:1.5em 0"><div class="wp-block-column">`;
    })
    .replace(P(`\\[col\\]`), '</div><div class="wp-block-column">')
    .replace(P(`\\[/columns\\]`), "</div></div>")
    .replace(/\[button([^\]]*)\]([\s\S]*?)\[\/button\]/gi, (_, a: string, label: string) => button(parseAttrs(a), label))
    .replace(/<p>\s*(<span class="wp-block-button"[\s\S]*?<\/span>)\s*<\/p>/gi, "$1");
}

/** Product ids used in a Markdown body, in order. */
export function productIds(md: string) {
  return [...md.matchAll(/\[product\s+id=["“]([^"”]+)["”]\s*\]/gi)].map((m) => m[1]);
}
