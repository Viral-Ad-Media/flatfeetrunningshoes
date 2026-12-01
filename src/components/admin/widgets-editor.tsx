"use client";

import { useState, useTransition } from "react";
import { saveSettings } from "@/app/admin/(dash)/settings/actions";
import type { Widget, WidgetArea } from "@/lib/settings";

const TYPES: { type: Widget["type"]; name: string; description: string }[] = [
  { type: "text", name: "Text", description: "Arbitrary text. Markdown links work." },
  { type: "recent-posts", name: "Recent Posts", description: "Your site’s most recent posts." },
  { type: "categories", name: "Categories", description: "A list of categories." },
  { type: "links", name: "Custom Links", description: "A short list of links." },
  { type: "product", name: "Affiliate Product", description: "One of your affiliate products." },
];

function blank(type: Widget["type"]): Widget {
  const id = Math.random().toString(36).slice(2, 10);
  switch (type) {
    case "text":
      return { id, type, title: "", text: "" };
    case "recent-posts":
      return { id, type, title: "Recent Posts", count: 5 };
    case "categories":
      return { id, type, title: "Categories" };
    case "links":
      return { id, type, title: "Links", links: [] };
    case "product":
      return { id, type, title: "Our Pick", productId: "" };
  }
}

/** Appearance › Widgets: add, edit, reorder and remove widgets per area. */
export function WidgetsEditor({ initial, areas, products }: { initial: Record<WidgetArea, Widget[]>; areas: { id: WidgetArea; name: string; description: string }[]; products: { id: string; name: string }[] }) {
  const [w, setW] = useState(initial);
  const [saved, setSaved] = useState(false);
  const [pending, start] = useTransition();
  const update = (area: WidgetArea, list: Widget[]) => {
    setW({ ...w, [area]: list });
    setSaved(false);
  };
  return (
    <>
      {saved && (
        <div className="notice notice-success">
          <p>Widgets saved.</p>
        </div>
      )}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: 20 }}>
        {areas.map((a) => {
          const list = w[a.id] ?? [];
          const edit = (i: number, patch: Partial<Widget>) => update(a.id, list.map((x, j) => (j === i ? ({ ...x, ...patch } as Widget) : x)));
          return (
            <div key={a.id} className="postbox">
              <div className="postbox-header">
                <h2>{a.name}</h2>
              </div>
              <div className="inside">
                <p className="description">{a.description}</p>
                {list.map((x, i) => (
                  <details key={x.id} open style={{ border: "1px solid #dcdcde", background: "#fff", marginBottom: 8 }}>
                    <summary style={{ padding: "8px 10px", cursor: "pointer", fontWeight: 600, background: "#f6f7f7" }}>
                      {TYPES.find((t) => t.type === x.type)?.name}
                      {x.title ? `: ${x.title}` : ""}
                    </summary>
                    <div style={{ padding: 10 }}>
                      <label style={{ display: "block" }}>
                        Title
                        <input type="text" className="large-text" value={x.title} onChange={(e) => edit(i, { title: e.target.value })} />
                      </label>
                      {x.type === "text" && (
                        <label style={{ display: "block", marginTop: 6 }}>
                          Content
                          <textarea className="large-text" rows={4} value={x.text} onChange={(e) => edit(i, { text: e.target.value })} />
                        </label>
                      )}
                      {x.type === "recent-posts" && (
                        <label style={{ display: "block", marginTop: 6 }}>
                          Number of posts to show{" "}
                          <input type="number" min={1} max={10} className="small-text" value={x.count} onChange={(e) => edit(i, { count: Number(e.target.value) || 5 })} />
                        </label>
                      )}
                      {x.type === "product" && (
                        <label style={{ display: "block", marginTop: 6 }}>
                          Product{" "}
                          <select value={x.productId} onChange={(e) => edit(i, { productId: e.target.value })}>
                            <option value="">— Select —</option>
                            {products.map((p) => (
                              <option key={p.id} value={p.id}>
                                {p.name}
                              </option>
                            ))}
                          </select>
                        </label>
                      )}
                      {x.type === "links" && (
                        <label style={{ display: "block", marginTop: 6 }}>
                          Links (one per line: Label | URL)
                          <textarea
                            className="large-text"
                            rows={4}
                            value={x.links.map((l) => `${l.label} | ${l.href}`).join("\n")}
                            onChange={(e) =>
                              edit(i, {
                                links: e.target.value
                                  .split("\n")
                                  .map((l) => l.split("|").map((s) => s.trim()))
                                  .filter((p) => p[0])
                                  .map(([label, href = "/"]) => ({ label, href })),
                              })
                            }
                          />
                        </label>
                      )}
                      <p style={{ display: "flex", gap: 6, marginBottom: 0 }}>
                        <button type="button" className="button button-small" disabled={i === 0} onClick={() => update(a.id, list.map((_, j) => list[j === i ? i - 1 : j === i - 1 ? i : j]))}>↑</button>
                        <button type="button" className="button button-small" disabled={i === list.length - 1} onClick={() => update(a.id, list.map((_, j) => list[j === i ? i + 1 : j === i + 1 ? i : j]))}>↓</button>
                        <button type="button" className="button-link-delete" style={{ marginLeft: "auto" }} onClick={() => update(a.id, list.filter((_, j) => j !== i))}>
                          Delete
                        </button>
                      </p>
                    </div>
                  </details>
                ))}
                <label style={{ display: "flex", gap: 6, alignItems: "center", marginTop: 10 }}>
                  <select
                    defaultValue=""
                    onChange={(e) => {
                      if (!e.target.value) return;
                      update(a.id, [...list, blank(e.target.value as Widget["type"])]);
                      e.target.value = "";
                    }}
                    aria-label={`Add widget to ${a.name}`}
                  >
                    <option value="">+ Add a widget…</option>
                    {TYPES.map((t) => (
                      <option key={t.type} value={t.type}>
                        {t.name}: {t.description}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            </div>
          );
        })}
      </div>
      <p className="submit">
        <button
          type="button"
          className="button button-primary"
          disabled={pending}
          onClick={() =>
            start(async () => {
              await saveSettings({ widgets: JSON.stringify(w) });
              setSaved(true);
            })
          }
        >
          Save Widgets
        </button>
      </p>
    </>
  );
}
