"use client";

import { useState } from "react";
import { GROUP_LABELS, parseKeywords, scoreLabel, type SeoGroup, type SeoResult } from "@/lib/seo/analyzer";

export type SeoFields = {
  focusKeyword: string;
  seoTitle: string;
  seoDescription: string;
  canonicalUrl: string;
  robots: string;
  schemaType: string;
  ogTitle: string;
  ogDescription: string;
  pillar: boolean;
};

type Props = {
  fields: SeoFields;
  set: <K extends keyof SeoFields>(k: K, v: SeoFields[K]) => void;
  slug: string;
  setSlug: (s: string) => void;
  result: SeoResult;
  resolvedTitle: string;
  resolvedDescription: string;
  titleTemplate: string;
  siteUrl: string;
  siteName: string;
  image: string;
  faqCount: number;
  jsonLd: string;
  type: "post" | "page";
};

const SCHEMAS = ["Article", "BlogPosting", "NewsArticle", "WebPage", "None"];

function Bar({ len, min, max }: { len: number; min: number; max: number }) {
  const pct = Math.min(100, (len / max) * 100);
  const color = len === 0 ? "#e5e5e5" : len > max ? "#ee5253" : len >= min ? "#10ac84" : "#ff9f43";
  return (
    <div className="rm-length">
      <span style={{ width: `${pct}%`, background: color }} />
    </div>
  );
}

function highlight(text: string, kw: string) {
  if (!kw) return text;
  const i = text.toLowerCase().indexOf(kw.toLowerCase());
  if (i < 0) return text;
  return (
    <>
      {text.slice(0, i)}
      <mark>{text.slice(i, i + kw.length)}</mark>
      {text.slice(i + kw.length)}
    </>
  );
}

export function ScoreBadge({ score, prefix = "" }: { score: number | null; prefix?: string }) {
  if (score === null) return <span className="rank-math-score none">{prefix}N/A</span>;
  return (
    <span className={`rank-math-score ${scoreLabel(score)}`}>
      {prefix}
      {score} / 100
    </span>
  );
}

export function RankMathPanel(p: Props) {
  const [tab, setTab] = useState<"general" | "advanced" | "schema" | "social">("general");
  const [device, setDevice] = useState<"desktop" | "mobile">("desktop");
  const [editing, setEditing] = useState(false);
  const [kwInput, setKwInput] = useState("");
  const keywords = parseKeywords(p.fields.focusKeyword);
  const primary = keywords[0] ?? "";
  const host = p.siteUrl.replace(/^https?:\/\//, "").replace(/\/$/, "");
  const robots = new Set(p.fields.robots.split(",").map((s) => s.trim()).filter(Boolean));

  const addKeyword = (k: string) => {
    const list = parseKeywords([...keywords, ...k.split(",")].join(","));
    p.set("focusKeyword", list.slice(0, 5).join(","));
    setKwInput("");
  };
  const removeKeyword = (k: string) => p.set("focusKeyword", keywords.filter((x) => x !== k).join(","));
  const setRobot = (flag: string, on: boolean) => {
    const next = new Set(robots);
    if (flag === "index" || flag === "noindex") {
      next.delete("index");
      next.delete("noindex");
      next.add(on ? flag : flag === "index" ? "noindex" : "index");
    } else if (flag === "nofollow") {
      next.delete("follow");
      next.delete("nofollow");
      next.add(on ? "nofollow" : "follow");
    } else if (on) next.add(flag);
    else next.delete(flag);
    p.set("robots", [...next].join(","));
  };

  const groups = (["basic", "additional", "title", "content"] as SeoGroup[]).map((g) => ({
    g,
    tests: p.result.tests.filter((t) => t.group === g),
  }));
  const dial = p.result.score;
  const dialColor = dial >= 80 ? "#10ac84" : dial >= 50 ? "#ff9f43" : "#ee5253";

  return (
    <div className="rm-box" id="rank-math-metabox">
      <div className="rm-box-header">
        <svg viewBox="0 0 20 20" width="20" height="20" aria-hidden fill="#fff">
          <path d="M3 15h3V9H3v6zm5 0h3V5H8v10zm5 0h3v-4h-3v4zM2 17h16v1H2z" />
        </svg>
        <strong>Rank Math SEO</strong>
        <span style={{ marginLeft: "auto" }}>
          <ScoreBadge score={dial} />
        </span>
      </div>
      <div className="rm-tabs" role="tablist">
        {(["general", "advanced", "schema", "social"] as const).map((t) => (
          <button key={t} type="button" role="tab" aria-selected={tab === t} className={tab === t ? "active" : ""} onClick={() => setTab(t)}>
            {t[0].toUpperCase() + t.slice(1)}
          </button>
        ))}
      </div>

      {tab === "general" && (
        <div className="rm-panel">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
            <strong>Preview</strong>
            <span style={{ display: "flex", gap: 4 }}>
              <button type="button" className={`button button-small ${device === "desktop" ? "button-primary" : ""}`} onClick={() => setDevice("desktop")}>
                Desktop
              </button>
              <button type="button" className={`button button-small ${device === "mobile" ? "button-primary" : ""}`} onClick={() => setDevice("mobile")}>
                Mobile
              </button>
            </span>
          </div>
          <div className={`serp ${device}`}>
            <div className="serp-url">
              <span className="serp-favicon">
                {/* eslint-disable-next-line @next/next/no-img-element -- tiny static SVG */}
                <img src="/icon.svg" alt="" width={18} height={18} />
              </span>
              <span>
                {p.siteName}
                <small>
                  https://{host} › {p.slug}
                </small>
              </span>
            </div>
            <div className="serp-title">{highlight(p.resolvedTitle.length > 60 ? p.resolvedTitle.slice(0, 60) + " …" : p.resolvedTitle, primary)}</div>
            <div className="serp-desc">
              {highlight(p.resolvedDescription.length > 160 ? p.resolvedDescription.slice(0, 160) + " …" : p.resolvedDescription || "Add a meta description.", primary)}
            </div>
          </div>
          <p style={{ marginTop: 8 }}>
            <button type="button" className="button" onClick={() => setEditing(!editing)}>
              {editing ? "Close Editor" : "Edit Snippet"}
            </button>
          </p>
          {editing && (
            <div style={{ borderTop: "1px solid #dcdcde", paddingTop: 12 }}>
              <div className="rm-field">
                <label htmlFor="rm-title">
                  Title <small>{p.resolvedTitle.length} / 60 (pixels follow length)</small>
                </label>
                <input
                  id="rm-title"
                  type="text"
                  className="large-text"
                  placeholder={p.titleTemplate}
                  value={p.fields.seoTitle}
                  onChange={(e) => p.set("seoTitle", e.target.value)}
                />
                <Bar len={p.resolvedTitle.length} min={40} max={60} />
                <p className="description">Variables: %title% %sep% %sitename% %currentyear%. Leave empty to use the default template.</p>
              </div>
              <div className="rm-field">
                <label htmlFor="rm-slug">
                  Permalink <small>{p.slug.length + 2} / 75</small>
                </label>
                <input id="rm-slug" type="text" className="large-text" value={p.slug} onChange={(e) => p.setSlug(e.target.value)} />
                <Bar len={p.slug.length + 2} min={1} max={75} />
              </div>
              <div className="rm-field">
                <label htmlFor="rm-desc">
                  Description <small>{p.resolvedDescription.length} / 160</small>
                </label>
                <textarea id="rm-desc" className="large-text" rows={3} placeholder="Uses the excerpt when empty." value={p.fields.seoDescription} onChange={(e) => p.set("seoDescription", e.target.value)} />
                <Bar len={p.resolvedDescription.length} min={120} max={160} />
              </div>
            </div>
          )}

          <div className="rm-field" style={{ marginTop: 16 }}>
            <label htmlFor="rm-kw">
              Focus Keyword <small>Up to 5. The first one is the primary keyword.</small>
            </label>
            <div className="rm-keywords">
              {keywords.map((k, i) => (
                <span key={k} className={`kw ${i === 0 ? "primary" : ""}`}>
                  {k}
                  {i === 0 && <span className="kw-score" style={{ background: dialColor }}>{dial}</span>}
                  <button type="button" className="ntdelbutton" style={{ color: i === 0 ? "#fff" : undefined }} aria-label={`Remove ${k}`} onClick={() => removeKeyword(k)}>
                    ×
                  </button>
                </span>
              ))}
              {keywords.length < 5 && (
                <input
                  id="rm-kw"
                  type="text"
                  placeholder={keywords.length ? "Add secondary keyword" : "Example: Rank Math SEO"}
                  value={kwInput}
                  onChange={(e) => setKwInput(e.target.value)}
                  onKeyDown={(e) => {
                    if ((e.key === "Enter" || e.key === ",") && kwInput.trim()) {
                      e.preventDefault();
                      addKeyword(kwInput);
                    }
                  }}
                  onBlur={() => kwInput.trim() && addKeyword(kwInput)}
                />
              )}
            </div>
            <label style={{ fontWeight: 400, justifyContent: "flex-start", gap: 6, marginTop: 8 }}>
              <input type="checkbox" checked={p.fields.pillar} onChange={(e) => p.set("pillar", e.target.checked)} /> This post is Pillar Content
            </label>
          </div>

          <div style={{ display: "flex", gap: 16, alignItems: "center", margin: "12px 0 16px" }}>
            <div className="rm-dial" style={{ background: `conic-gradient(${dialColor} ${dial * 3.6}deg, #e5e5e5 0)` }}>
              <span>{dial}</span>
            </div>
            <div className="description">
              {p.result.wordCount} words · Keyword density {p.result.density}% ({p.result.keywordCount}×)
              {p.result.secondary.length > 0 && (
                <div>
                  Secondary:{" "}
                  {p.result.secondary.map((s) => (
                    <span key={s.keyword} style={{ marginRight: 10 }}>
                      {s.keyword} <b style={{ color: s.inContent ? "#10ac84" : "#ee5253" }}>{s.count}×</b>
                      {s.inSubheading ? " · in H2/H3" : ""}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          {groups.map(({ g, tests }) => {
            const errors = tests.filter((t) => t.status !== "pass").length;
            return (
              <details key={g} className="rm-group" open={g === "basic" || errors > 0}>
                <summary>
                  {GROUP_LABELS[g]}
                  <span className="errors" style={{ background: errors ? "#ee5253" : "#10ac84" }}>
                    {errors ? `${errors} Error${errors > 1 ? "s" : ""}` : "All Good"}
                  </span>
                </summary>
                <ul>
                  {tests.map((t) => (
                    <li key={t.id}>
                      <span className={`rm-icon ${t.status}`}>{t.status === "pass" ? "✓" : t.status === "warn" ? "!" : "×"}</span>
                      <span>{t.message}</span>
                    </li>
                  ))}
                </ul>
              </details>
            );
          })}
        </div>
      )}

      {tab === "advanced" && (
        <div className="rm-panel">
          <div className="rm-field">
            <label>Robots Meta</label>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0,1fr))", gap: 6 }}>
              {[
                ["index", robots.has("index") || !robots.has("noindex")],
                ["noindex", robots.has("noindex")],
                ["nofollow", robots.has("nofollow")],
                ["noarchive", robots.has("noarchive")],
                ["noimageindex", robots.has("noimageindex")],
                ["nosnippet", robots.has("nosnippet")],
              ].map(([flag, on]) => (
                <label key={String(flag)} style={{ fontWeight: 400, justifyContent: "flex-start", gap: 6 }}>
                  <input type="checkbox" checked={Boolean(on)} onChange={(e) => setRobot(String(flag), e.target.checked)} /> {String(flag)}
                </label>
              ))}
            </div>
          </div>
          <div className="rm-field">
            <label htmlFor="rm-canonical">Canonical URL</label>
            <input
              id="rm-canonical"
              type="url"
              className="large-text"
              placeholder={`https://${host}/${p.slug}/`}
              value={p.fields.canonicalUrl}
              onChange={(e) => p.set("canonicalUrl", e.target.value)}
            />
            <p className="description">Leave empty to use this page&apos;s own address.</p>
          </div>
        </div>
      )}

      {tab === "schema" && (
        <div className="rm-panel">
          <div className="rm-field">
            <label htmlFor="rm-schema">Schema Type</label>
            <select id="rm-schema" value={p.fields.schemaType} onChange={(e) => p.set("schemaType", e.target.value)}>
              {SCHEMAS.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </div>
          <p className="description">
            {p.faqCount
              ? `FAQ schema: ${p.faqCount} questions found under the "Frequently asked questions" heading are added as FAQPage markup.`
              : 'Add an H2 called "Frequently asked questions" with each question as an H3 to get FAQPage schema.'}{" "}
            {p.type === "post" && "BreadcrumbList schema is added automatically."}
          </p>
          <label style={{ fontWeight: 600, display: "block", margin: "12px 0 4px" }}>JSON-LD preview</label>
          <pre style={{ background: "#1d2327", color: "#c3e88d", padding: 12, maxHeight: 320, overflow: "auto", fontSize: 12, whiteSpace: "pre-wrap" }}>{p.jsonLd}</pre>
        </div>
      )}

      {tab === "social" && (
        <div className="rm-panel">
          <div className="rm-field">
            <label htmlFor="rm-og-title">Facebook &amp; X Title</label>
            <input id="rm-og-title" type="text" className="large-text" placeholder={p.resolvedTitle} value={p.fields.ogTitle} onChange={(e) => p.set("ogTitle", e.target.value)} />
          </div>
          <div className="rm-field">
            <label htmlFor="rm-og-desc">Facebook &amp; X Description</label>
            <textarea id="rm-og-desc" className="large-text" rows={3} placeholder={p.resolvedDescription} value={p.fields.ogDescription} onChange={(e) => p.set("ogDescription", e.target.value)} />
          </div>
          <div style={{ border: "1px solid #dcdcde", maxWidth: 500, fontFamily: "Helvetica, Arial, sans-serif" }}>
            {p.image && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={p.image} alt="" style={{ width: "100%", aspectRatio: "1.91/1", objectFit: "cover", display: "block" }} />
            )}
            <div style={{ background: "#f2f3f5", padding: "10px 12px" }}>
              <div style={{ fontSize: 12, color: "#606770", textTransform: "uppercase" }}>{host}</div>
              <div style={{ fontWeight: 600, fontSize: 16, color: "#1d2129" }}>{p.fields.ogTitle || p.resolvedTitle}</div>
              <div style={{ fontSize: 14, color: "#606770" }}>{(p.fields.ogDescription || p.resolvedDescription).slice(0, 110)}</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
