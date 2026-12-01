"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";
import { autosave, discardAutosave, previewHtml, saveContent, trashItems, type ContentPayload, type ItemType } from "@/app/admin/(dash)/content-actions";
import { expandBlocks } from "@/lib/blocks";
import type { LibraryItem } from "@/lib/media";
import { renderMarkdown } from "@/lib/markdown";
import type { Category } from "@/lib/site";
import { analyzeSeo, countWords, parseKeywords, stripHtml } from "@/lib/seo/analyzer";
import { extractFaqs, resolveSeoDescription, resolveSeoTitle, type TitleVars } from "@/lib/seo/title";
import { Icon } from "./icons";
import { MediaModal } from "./media-modal";
import { RankMathPanel, ScoreBadge, type SeoFields } from "./rank-math-panel";

export type EditorValues = ContentPayload & { categories: string[]; tags: string[] };

type ProductOption = { id: string; name: string };

type Props = {
  type: ItemType;
  id: string | null;
  initial: EditorValues;
  categories: Category[];
  allTags: string[];
  media: LibraryItem[];
  products: ProductOption[];
  usedKeywords: string[];
  titleTemplate: string;
  vars: TitleVars;
  siteUrl: string;
  canPublish: boolean;
  revisionCount: number;
  autosaved: { title: string; description: string; body: string; createdAt: string } | null;
  lastSaved: string | null;
  authorName: string;
};

const slugify = (s: string) =>
  s
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 70)
    .replace(/-$/, "");

const fmtDate = (iso: string) =>
  new Date(iso).toLocaleString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" });

function Box({ title, children, id }: { title: string; children: React.ReactNode; id?: string }) {
  const [closed, setClosed] = useState(false);
  return (
    <div className={`postbox ${closed ? "closed" : ""}`} id={id}>
      <div className="postbox-header">
        <h2>{title}</h2>
        <button type="button" className="handlediv" aria-expanded={!closed} onClick={() => setClosed(!closed)} aria-label={`Toggle panel: ${title}`}>
          {closed ? "▾" : "▴"}
        </button>
      </div>
      <div className="inside">{children}</div>
    </div>
  );
}

export function Editor(props: Props) {
  const { type } = props;
  const router = useRouter();
  const [v, setV] = useState<EditorValues>(props.initial);
  const [id, setId] = useState(props.id);
  const [dirty, setDirty] = useState(false);
  const [slugTouched, setSlugTouched] = useState(!!props.id);
  const [editingSlug, setEditingSlug] = useState(false);
  const [mode, setMode] = useState<"text" | "visual">("text");
  const [visual, setVisual] = useState("");
  const [notice, setNotice] = useState<{ kind: "success" | "error" | "warning"; text: React.ReactNode } | null>(null);
  const [savedAt, setSavedAt] = useState(props.lastSaved);
  const [autosavedAt, setAutosavedAt] = useState<string | null>(null);
  const [autosaveOffer, setAutosaveOffer] = useState(props.autosaved);
  const [modal, setModal] = useState<null | "insert" | "featured" | "gallery">(null);
  const [productPicker, setProductPicker] = useState(false);
  const [tagInput, setTagInput] = useState("");
  const [showDate, setShowDate] = useState(false);
  const [pending, startTransition] = useTransition();
  const bodyRef = useRef<HTMLTextAreaElement>(null);

  const set = useCallback(<K extends keyof EditorValues>(k: K, val: EditorValues[K]) => {
    setV((prev) => ({ ...prev, [k]: val }));
    setDirty(true);
  }, []);

  // New items: the permalink follows the title until it is edited by hand.
  useEffect(() => {
    if (!slugTouched) setV((prev) => ({ ...prev, slug: slugify(prev.title) }));
  }, [v.title, slugTouched]);

  // Warn before leaving with unsaved changes.
  useEffect(() => {
    const h = (e: BeforeUnloadEvent) => {
      if (dirty) e.preventDefault();
    };
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [dirty]);

  // Autosave every 60 seconds while there are unsaved changes, like WordPress.
  const latest = useRef(v);
  latest.current = v;
  useEffect(() => {
    if (!id) return;
    const t = setInterval(async () => {
      if (!dirtyRef.current) return;
      const { title, description, body } = latest.current;
      try {
        const r = await autosave(type, id, { title, description: description ?? "", body });
        setAutosavedAt(r.savedAt);
      } catch {}
    }, 60_000);
    return () => clearInterval(t);
  }, [id, type]);
  const dirtyRef = useRef(dirty);
  dirtyRef.current = dirty;

  const html = useMemo(() => expandBlocks(renderMarkdown(v.body)), [v.body]);
  const seoFields: SeoFields = {
    focusKeyword: v.focusKeyword ?? "",
    seoTitle: v.seoTitle ?? "",
    seoDescription: v.seoDescription ?? "",
    canonicalUrl: v.canonicalUrl ?? "",
    robots: v.robots ?? "index,follow",
    schemaType: v.schemaType ?? "Article",
    ogTitle: v.ogTitle ?? "",
    ogDescription: v.ogDescription ?? "",
    pillar: v.pillar ?? false,
  };
  const resolvedTitle = resolveSeoTitle({ title: v.title, seoTitle: seoFields.seoTitle }, props.titleTemplate, props.vars);
  const resolvedDescription = resolveSeoDescription({ description: v.description ?? "", seoDescription: seoFields.seoDescription });
  const host = (() => {
    try {
      return new URL(props.siteUrl).hostname;
    } catch {
      return "";
    }
  })();
  const result = useMemo(
    () =>
      analyzeSeo({
        keywords: parseKeywords(seoFields.focusKeyword),
        seoTitle: resolvedTitle,
        seoDescription: resolvedDescription,
        slug: v.slug,
        html,
        featuredImageAlt: v.imageAlt,
        siteHost: host,
        usedKeywords: props.usedKeywords,
      }),
    [seoFields.focusKeyword, resolvedTitle, resolvedDescription, v.slug, html, v.imageAlt, host, props.usedKeywords],
  );
  const faqs = useMemo(() => extractFaqs(v.body), [v.body]);
  const url = `${props.siteUrl.replace(/\/$/, "")}/${v.slug}/`;
  const jsonLd = useMemo(() => {
    const graph: object[] = [];
    if (seoFields.schemaType !== "None")
      graph.push({
        "@type": seoFields.schemaType,
        headline: resolvedTitle,
        description: resolvedDescription,
        ...(v.image ? { image: new URL(v.image, props.siteUrl).toString() } : {}),
        datePublished: v.publishedAt,
        author: { "@type": "Person", name: props.authorName },
        mainEntityOfPage: url,
      });
    if (faqs.length)
      graph.push({
        "@type": "FAQPage",
        mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.question, acceptedAnswer: { "@type": "Answer", text: f.answer } })),
      });
    return JSON.stringify({ "@context": "https://schema.org", "@graph": graph }, null, 2);
  }, [seoFields.schemaType, resolvedTitle, resolvedDescription, v.image, v.publishedAt, props.authorName, props.siteUrl, url, faqs]);

  const words = countWords(stripHtml(html));

  /* ---------- text editor helpers ---------- */
  const insert = (before: string, after = "", placeholder = "") => {
    const el = bodyRef.current;
    if (!el) return set("body", v.body + before + placeholder + after);
    const { selectionStart: s, selectionEnd: e } = el;
    const sel = v.body.slice(s, e) || placeholder;
    const next = v.body.slice(0, s) + before + sel + after + v.body.slice(e);
    set("body", next);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(s + before.length, s + before.length + sel.length);
    });
  };
  const block = (text: string) => insert(`\n\n${text}\n\n`);

  async function showVisual() {
    setMode("visual");
    setVisual("<p>Loading preview…</p>");
    try {
      setVisual(await previewHtml(v.body));
    } catch {
      setVisual(html);
    }
  }

  function save(status?: "draft" | "pending" | "published") {
    const payload: ContentPayload = { ...v, status: status ?? v.status };
    startTransition(async () => {
      const r = await saveContent(type, id, payload);
      if (r.error) {
        setNotice({ kind: "error", text: r.error });
        return;
      }
      setDirty(false);
      setSavedAt(r.savedAt ?? null);
      setAutosaveOffer(null);
      setV((prev) => ({ ...prev, status: (r.status as EditorValues["status"]) ?? prev.status }));
      const label = type === "post" ? "Post" : "Page";
      const verb = r.status === "published" ? (v.status === "published" ? "updated" : "published") : r.status === "pending" ? "submitted for review" : "draft updated";
      setNotice({
        kind: "success",
        text: (
          <>
            {label} {verb}.{" "}
            <a href={r.status === "published" ? `/${v.slug}/` : `/admin/preview/${type}/${r.id}/`} target="_blank">
              {r.status === "published" ? `View ${label.toLowerCase()}` : `Preview ${label.toLowerCase()}`}
            </a>
          </>
        ),
      });
      if (!id && r.id) {
        setId(r.id);
        router.replace(`/admin/${type}s/${r.id}/`);
      } else router.refresh();
    });
  }

  function trash() {
    if (!id) return;
    if (!confirm(`Move this ${type} to the Trash?`)) return;
    startTransition(async () => {
      await trashItems(type, [id]);
      router.push(`/admin/${type}s/?trashed=1`);
    });
  }

  /* ---------- categories tree ---------- */
  const tree = (parent: string | undefined): React.ReactNode => {
    const children = props.categories.filter((c) => (c.parent ?? undefined) === parent && c.key !== "blog");
    if (!children.length) return null;
    return children.map((c) => (
      <li key={c.key}>
        <label>
          <input
            type="checkbox"
            checked={v.categories.includes(c.key)}
            onChange={(e) => set("categories", e.target.checked ? [...v.categories, c.key] : v.categories.filter((k) => k !== c.key))}
          />{" "}
          {c.title}
        </label>
        {props.categories.some((x) => x.parent === c.path) && <ul>{tree(c.path)}</ul>}
      </li>
    ));
  };

  const addTags = (raw: string) => {
    const add = raw.split(",").map((t) => t.trim()).filter(Boolean);
    const next = [...v.tags];
    for (const t of add) if (!next.some((x) => x.toLowerCase() === t.toLowerCase())) next.push(t);
    set("tags", next);
    setTagInput("");
  };

  const statusLabel = { draft: "Draft", pending: "Pending Review", published: "Published" }[v.status ?? "draft"];
  const primaryLabel = !props.canPublish ? "Submit for Review" : v.status === "published" && props.id ? "Update" : "Publish";
  const label = type === "post" ? "Post" : "Page";

  return (
    <div className="wrap">
      <h1 className="wp-heading-inline">{id ? `Edit ${label}` : `Add New ${label}`}</h1>
      {id && (
        <Link href={`/admin/${type}s/new/`} className="page-title-action">
          Add New {label}
        </Link>
      )}
      <hr className="wp-header-end" />

      {autosaveOffer && (
        <div className="notice notice-warning">
          <p>
            There is an autosave of this {type} that is more recent than the version below ({fmtDate(autosaveOffer.createdAt)}).{" "}
            <button
              type="button"
              className="button-link"
              onClick={() => {
                setV((p) => ({ ...p, title: autosaveOffer.title, description: autosaveOffer.description, body: autosaveOffer.body }));
                setDirty(true);
                setAutosaveOffer(null);
              }}
            >
              Restore the autosave
            </button>{" "}
            or{" "}
            <button
              type="button"
              className="button-link"
              onClick={async () => {
                if (id) await discardAutosave(type, id);
                setAutosaveOffer(null);
              }}
            >
              discard it
            </button>
            .
          </p>
        </div>
      )}
      {notice && (
        <div className={`notice notice-${notice.kind}`} role="status">
          <p>{notice.text}</p>
        </div>
      )}

      <div id="poststuff">
        <div id="post-body" className="columns-2">
          <div id="post-body-content">
            <div id="titlediv">
              <label className="screen-reader-text" htmlFor="title" style={{ position: "absolute", left: -9999 }}>
                Add title
              </label>
              <input id="title" type="text" placeholder="Add title" value={v.title} onChange={(e) => set("title", e.target.value)} autoComplete="off" />
              <div id="edit-slug-box">
                <strong>Permalink:</strong>
                {editingSlug ? (
                  <>
                    <span>{props.siteUrl.replace(/\/$/, "")}/</span>
                    <input
                      type="text"
                      value={v.slug}
                      onChange={(e) => {
                        setSlugTouched(true);
                        set("slug", e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-"));
                      }}
                    />
                    /{" "}
                    <button type="button" className="button button-small" onClick={() => setEditingSlug(false)}>
                      OK
                    </button>
                  </>
                ) : (
                  <>
                    <a href={v.status === "published" ? `/${v.slug}/` : "#"} target="_blank">
                      {props.siteUrl.replace(/\/$/, "")}/<b>{v.slug || "…"}</b>/
                    </a>
                    <button type="button" className="button button-small" onClick={() => setEditingSlug(true)}>
                      Edit
                    </button>
                  </>
                )}
              </div>
            </div>

            <div className="wp-media-buttons" style={{ marginTop: 14 }}>
              <button type="button" className="button" onClick={() => setModal("insert")}>
                <Icon name="media" className="h-4 w-4" /> Add Media
              </button>
              <button type="button" className="button" onClick={() => setModal("gallery")}>
                Gallery
              </button>
              {type === "post" && (
                <button type="button" className="button" onClick={() => setProductPicker(true)}>
                  Affiliate Product
                </button>
              )}
              <button type="button" className="button" onClick={() => block("[columns]\n\nFirst column text.\n\n[col]\n\nSecond column text.\n\n[/columns]")}>
                Columns
              </button>
              <button
                type="button"
                className="button"
                onClick={() => {
                  const u = prompt("Button link (for example /insoles-for-flat-feet/ or https://…)", "/");
                  if (u) block(`[button url="${u}" style="primary" align="center"]Button text[/button]`);
                }}
              >
                Button
              </button>
              <button
                type="button"
                className="button"
                onClick={() => {
                  const u = prompt("YouTube or Vimeo URL");
                  if (!u) return;
                  const yt = u.match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([\w-]{6,})/);
                  const vm = u.match(/vimeo\.com\/(?:video\/)?(\d+)/);
                  if (yt) block(`[youtube id="${yt[1]}"]`);
                  else if (vm) block(`[vimeo id="${vm[1]}"]`);
                  else alert("That doesn't look like a YouTube or Vimeo link.");
                }}
              >
                Embed Video
              </button>
            </div>

            <div className="wp-editor-wrap">
              <div className="wp-editor-tabs">
                <button type="button" className={`wp-switch-editor ${mode === "visual" ? "active" : ""}`} onClick={showVisual}>
                  Visual
                </button>
                <button type="button" className={`wp-switch-editor ${mode === "text" ? "active" : ""}`} onClick={() => setMode("text")}>
                  Text
                </button>
              </div>
              {mode === "text" ? (
                <>
                  <div className="quicktags-toolbar" role="toolbar" aria-label="Formatting">
                    <button type="button" onClick={() => insert("**", "**", "bold text")}>
                      <b>b</b>
                    </button>
                    <button type="button" onClick={() => insert("_", "_", "italic text")}>
                      <i>i</i>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const u = prompt("Link URL", "https://");
                        if (u) insert("[", `](${u})`, "link text");
                      }}
                    >
                      link
                    </button>
                    <button type="button" onClick={() => insert("\n\n## ", "\n\n", "Heading")}>
                      H2
                    </button>
                    <button type="button" onClick={() => insert("\n\n### ", "\n\n", "Subheading")}>
                      H3
                    </button>
                    <button type="button" onClick={() => insert("\n> ", "\n", "Quote")}>
                      b-quote
                    </button>
                    <button type="button" onClick={() => insert("\n- ", "\n", "List item")}>
                      ul
                    </button>
                    <button type="button" onClick={() => insert("\n1. ", "\n", "List item")}>
                      ol
                    </button>
                    <button type="button" onClick={() => insert("`", "`", "code")}>
                      code
                    </button>
                    <button type="button" onClick={() => block("| Column 1 | Column 2 |\n| --- | --- |\n| Cell | Cell |")}>
                      table
                    </button>
                    <button type="button" onClick={() => block("## Frequently asked questions\n\n### Question?\n\nAnswer.")}>
                      FAQ
                    </button>
                  </div>
                  <textarea ref={bodyRef} className="wp-editor-area" rows={24} value={v.body} onChange={(e) => set("body", e.target.value)} aria-label="Content (Markdown)" />
                </>
              ) : (
                // Sandboxed so scripts in post content never run inside the admin.
                <iframe
                  title="Visual preview"
                  sandbox=""
                  className="wp-visual"
                  style={{ width: "100%", border: 0, height: "70vh", padding: 0 }}
                  srcDoc={`<!doctype html><meta charset="utf-8"><style>body{font:16px/1.6 Georgia,serif;color:#1d2327;margin:16px 20px}img{max-width:100%;height:auto}h2{font-size:1.5em}a{color:#2271b1}table{border-collapse:collapse}td,th{border:1px solid #ddd;padding:4px 8px}</style>${visual}`}
                />
              )}
              <div id="post-status-info">
                <span>Word count: {words}</span>
                <span>
                  {autosavedAt
                    ? `Draft saved at ${new Date(autosavedAt).toLocaleTimeString()}.`
                    : savedAt
                      ? `Last edited on ${fmtDate(savedAt)}`
                      : dirty
                        ? "Unsaved changes"
                        : ""}
                </span>
              </div>
            </div>

            <div style={{ marginTop: 20 }}>
              <Box title="Excerpt">
                <textarea className="large-text" rows={3} value={v.description} onChange={(e) => set("description", e.target.value)} aria-label="Excerpt" />
                <p className="description">Excerpts are optional hand-crafted summaries of your content. Shown under the title and used as the meta description when none is set.</p>
              </Box>
              <RankMathPanel
                type={type}
                fields={seoFields}
                set={(k, val) => set(k as keyof EditorValues, val as never)}
                slug={v.slug}
                setSlug={(s) => {
                  setSlugTouched(true);
                  set("slug", s.toLowerCase().replace(/[^a-z0-9-]/g, "-"));
                }}
                result={result}
                resolvedTitle={resolvedTitle}
                resolvedDescription={resolvedDescription}
                titleTemplate={props.titleTemplate}
                siteUrl={props.siteUrl}
                siteName={props.vars.blogname}
                image={v.image ?? ""}
                faqCount={faqs.length}
                jsonLd={jsonLd}
              />
            </div>
          </div>

          <div id="postbox-container-1">
            <Box title="Publish" id="submitdiv">
              <div style={{ margin: "-11px -12px -12px" }}>
                <div id="minor-publishing-actions">
                  <button type="button" className="button" disabled={pending} onClick={() => save(v.status === "published" ? "published" : "draft")}>
                    {v.status === "published" ? "Save" : "Save Draft"}
                  </button>
                  {id && (
                    <a className="button" href={`/admin/preview/${type}/${id}/`} target="_blank">
                      Preview
                    </a>
                  )}
                </div>
                <div className="misc-pub-section">
                  <Icon name="pin" /> Status: <b>{statusLabel}</b>
                  {props.canPublish && (
                    <select value={v.status} onChange={(e) => set("status", e.target.value as EditorValues["status"])} style={{ minHeight: 24, fontSize: 12 }} aria-label="Status">
                      <option value="draft">Draft</option>
                      <option value="pending">Pending Review</option>
                      <option value="published">Published</option>
                    </select>
                  )}
                </div>
                <div className="misc-pub-section">
                  <Icon name="eye" /> Visibility: <b>{v.robots?.includes("noindex") ? "Public (noindex)" : "Public"}</b>
                </div>
                {id && (
                  <div className="misc-pub-section">
                    <Icon name="backup" /> Revisions: <b>{props.revisionCount}</b>{" "}
                    <Link href={`/admin/revisions/${type}/${id}/`}>Browse</Link>
                  </div>
                )}
                <div className="misc-pub-section">
                  <Icon name="calendar" /> {v.status === "published" ? "Published on:" : "Publish"}{" "}
                  <b>{v.publishedAt ? fmtDate(v.publishedAt) : "immediately"}</b>{" "}
                  <button type="button" className="button-link" onClick={() => setShowDate(!showDate)}>
                    Edit
                  </button>
                  {showDate && (
                    <input
                      type="datetime-local"
                      value={v.publishedAt ? new Date(new Date(v.publishedAt).getTime() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16) : ""}
                      onChange={(e) => set("publishedAt", e.target.value ? new Date(e.target.value).toISOString() : undefined)}
                    />
                  )}
                </div>
                <div className="misc-pub-section">
                  <Icon name="rankmath" /> Rank Math: <ScoreBadge score={result.score} />
                </div>
                <div id="major-publishing-actions">
                  {id ? (
                    <button type="button" className="submitdelete" onClick={trash}>
                      Move to Trash
                    </button>
                  ) : (
                    <span />
                  )}
                  <button type="button" className="button button-primary button-large" disabled={pending} onClick={() => save(props.canPublish ? "published" : "pending")}>
                    {pending ? "Saving…" : primaryLabel}
                  </button>
                </div>
              </div>
            </Box>

            {type === "post" && (
              <>
                <Box title="Categories" id="categorydiv">
                  <div className="categorydiv">
                    <div className="tabs-panel">
                      <ul className="categorychecklist">{tree(undefined)}</ul>
                    </div>
                    <p>
                      <Link href="/admin/categories/" target="_blank">
                        + Add New Category
                      </Link>
                    </p>
                  </div>
                </Box>
                <Box title="Tags" id="tagsdiv">
                  <div style={{ display: "flex", gap: 4 }}>
                    <input
                      type="text"
                      list="all-tags"
                      value={tagInput}
                      onChange={(e) => setTagInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          addTags(tagInput);
                        }
                      }}
                      style={{ flex: 1, minWidth: 0 }}
                      aria-label="Add new tag"
                    />
                    <button type="button" className="button" onClick={() => addTags(tagInput)}>
                      Add
                    </button>
                  </div>
                  <datalist id="all-tags">
                    {props.allTags.map((t) => (
                      <option key={t} value={t} />
                    ))}
                  </datalist>
                  <p className="description">Separate tags with commas</p>
                  <div className="tagchecklist">
                    {v.tags.map((t) => (
                      <span key={t}>
                        <button type="button" className="ntdelbutton" aria-label={`Remove term: ${t}`} onClick={() => set("tags", v.tags.filter((x) => x !== t))}>
                          ⊗
                        </button>
                        {t}
                      </span>
                    ))}
                  </div>
                </Box>
                <Box title="Table of Contents">
                  <label style={{ display: "flex", gap: 6, alignItems: "center" }}>
                    <input type="checkbox" checked={v.showToc ?? true} onChange={(e) => set("showToc", e.target.checked)} /> Show table of contents
                  </label>
                  <p className="description">Lists the H2 headings at the top of the article. Needs at least three H2 headings.</p>
                </Box>
                <Box title="Featured image" id="postimagediv">
                  {v.image ? (
                    <>
                      <button type="button" onClick={() => setModal("featured")} style={{ border: 0, padding: 0, background: "none", cursor: "pointer", width: "100%" }}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={v.image} alt={v.imageAlt} style={{ width: "100%", height: "auto", display: "block" }} />
                      </button>
                      <label style={{ display: "block", marginTop: 8 }}>
                        Alt text
                        <input type="text" className="large-text" value={v.imageAlt} onChange={(e) => set("imageAlt", e.target.value)} />
                      </label>
                      <p>
                        <button type="button" className="button-link-delete" onClick={() => set("image", "")}>
                          Remove featured image
                        </button>
                      </p>
                    </>
                  ) : (
                    <button type="button" className="button-link" onClick={() => setModal("featured")}>
                      Set featured image
                    </button>
                  )}
                </Box>
              </>
            )}
          </div>
        </div>
      </div>

      {modal && (
        <MediaModal
          items={props.media}
          title={modal === "featured" ? "Featured image" : modal === "gallery" ? "Create gallery" : "Add Media"}
          button={modal === "featured" ? "Set featured image" : modal === "gallery" ? "Insert gallery" : "Insert into post"}
          multiple={modal === "gallery"}
          onClose={() => setModal(null)}
          onSelect={(items) => {
            if (modal === "featured") {
              set("image", items[0].url);
              if (!v.imageAlt) set("imageAlt", items[0].alt || items[0].title);
            } else if (modal === "gallery") {
              block(`[gallery images="${items.map((i) => `${i.url}|${(i.alt || i.title).replace(/[,|"]/g, " ")}`).join(",")}" columns="3"]`);
            } else {
              const i = items[0];
              block(`![${(i.alt || i.title).replace(/[[\]]/g, "")}](${i.url})`);
            }
            setModal(null);
          }}
        />
      )}
      {productPicker && (
        <>
          <div className="media-modal-backdrop" onClick={() => setProductPicker(false)} />
          <div className="media-modal" style={{ inset: "15% 25%" }} role="dialog" aria-modal aria-label="Insert affiliate product">
            <div className="media-modal-title">
              <h1>Insert affiliate product</h1>
              <button type="button" className="button-link" style={{ fontSize: 22, textDecoration: "none" }} onClick={() => setProductPicker(false)}>
                ×
              </button>
            </div>
            <div style={{ padding: 16, overflow: "auto", flex: 1 }}>
              {props.products.length ? (
                <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>
                  {props.products.map((p) => (
                    <li key={p.id} style={{ display: "flex", justifyContent: "space-between", padding: "8px 0", borderBottom: "1px solid #f0f0f1" }}>
                      {p.name}
                      <button
                        type="button"
                        className="button button-small"
                        onClick={() => {
                          block(`[product id="${p.id}"]`);
                          setProductPicker(false);
                        }}
                      >
                        Insert
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p>No products yet.</p>
              )}
              <p>
                <Link href="/admin/products/new/" target="_blank">
                  + Add New Product
                </Link>{" "}
                (opens in a new tab; reopen this dialog after saving)
              </p>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
