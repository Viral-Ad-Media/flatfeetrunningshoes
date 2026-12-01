"use client";

import { useState, useTransition } from "react";
import { saveSettings } from "@/app/admin/(dash)/settings/actions";
import type { MenuItem } from "@/lib/settings";

type Flat = { label: string; href: string; depth: 0 | 1 };
type Source = { title: string; items: { label: string; href: string }[] };

const flatten = (items: MenuItem[]): Flat[] => items.flatMap((i) => [{ label: i.label, href: i.href, depth: 0 as const }, ...(i.children ?? []).map((c) => ({ label: c.label, href: c.href, depth: 1 as const }))]);
const nest = (flat: Flat[]): MenuItem[] => {
  const out: MenuItem[] = [];
  for (const f of flat) {
    if (f.depth === 1 && out.length) (out[out.length - 1].children ??= []).push({ label: f.label, href: f.href });
    else out.push({ label: f.label, href: f.href });
  }
  return out;
};

/** Appearance › Menus: pick a location, add pages/posts/categories/custom links, reorder and nest. */
export function MenusEditor({ primary, footer, sources }: { primary: MenuItem[]; footer: MenuItem[]; sources: Source[] }) {
  const [loc, setLoc] = useState<"primary" | "footer">("primary");
  const [menus, setMenus] = useState({ primary: flatten(primary), footer: flatten(footer) });
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const [custom, setCustom] = useState({ label: "", href: "https://" });
  const [saved, setSaved] = useState(false);
  const [pending, start] = useTransition();
  const items = menus[loc];
  const setItems = (next: Flat[]) => {
    setMenus({ ...menus, [loc]: next });
    setSaved(false);
  };
  const move = (i: number, d: -1 | 1) => {
    const j = i + d;
    if (j < 0 || j >= items.length) return;
    const n = [...items];
    [n[i], n[j]] = [n[j], n[i]];
    if (n[0].depth === 1) n[0] = { ...n[0], depth: 0 };
    setItems(n);
  };
  return (
    <>
      <div className="postbox" style={{ padding: "10px 12px", display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
        <label htmlFor="menu-loc">Select a menu to edit:</label>
        <select id="menu-loc" value={loc} onChange={(e) => setLoc(e.target.value as "primary" | "footer")}>
          <option value="primary">Main Menu (Primary location: header)</option>
          <option value="footer">Footer Menu (Footer location)</option>
        </select>
      </div>
      {saved && (
        <div className="notice notice-success">
          <p>
            <strong>{loc === "primary" ? "Main Menu" : "Footer Menu"}</strong> has been updated.
          </p>
        </div>
      )}
      <div style={{ display: "grid", gridTemplateColumns: "280px minmax(0,1fr)", gap: 20 }}>
        <div>
          <h2 style={{ fontSize: 14 }}>Add menu items</h2>
          {sources.map((s) => (
            <details key={s.title} className="postbox" open={s.title === "Pages"}>
              <summary style={{ padding: "8px 12px", fontWeight: 600, cursor: "pointer" }}>{s.title}</summary>
              <div className="inside" style={{ maxHeight: 220, overflow: "auto" }}>
                {s.items.map((it) => {
                  const k = s.title + it.href;
                  return (
                    <label key={k} style={{ display: "block", padding: "2px 0" }}>
                      <input type="checkbox" checked={!!checked[k]} onChange={(e) => setChecked({ ...checked, [k]: e.target.checked })} /> {it.label}
                    </label>
                  );
                })}
                {!s.items.length && <p className="description">Nothing here yet.</p>}
              </div>
              <div style={{ padding: "0 12px 10px", textAlign: "right" }}>
                <button
                  type="button"
                  className="button"
                  onClick={() => {
                    const add = s.items.filter((it) => checked[s.title + it.href]).map((it) => ({ ...it, depth: 0 as const }));
                    setItems([...items, ...add]);
                    setChecked({});
                  }}
                >
                  Add to Menu
                </button>
              </div>
            </details>
          ))}
          <details className="postbox">
            <summary style={{ padding: "8px 12px", fontWeight: 600, cursor: "pointer" }}>Custom Links</summary>
            <div className="inside">
              <label style={{ display: "block" }}>
                URL
                <input type="text" className="large-text" value={custom.href} onChange={(e) => setCustom({ ...custom, href: e.target.value })} />
              </label>
              <label style={{ display: "block", marginTop: 6 }}>
                Link Text
                <input type="text" className="large-text" value={custom.label} onChange={(e) => setCustom({ ...custom, label: e.target.value })} />
              </label>
              <p style={{ textAlign: "right" }}>
                <button
                  type="button"
                  className="button"
                  disabled={!custom.label || custom.href.length < 2}
                  onClick={() => {
                    setItems([...items, { ...custom, depth: 0 }]);
                    setCustom({ label: "", href: "https://" });
                  }}
                >
                  Add to Menu
                </button>
              </p>
            </div>
          </details>
        </div>
        <div>
          <div className="postbox">
            <div className="postbox-header">
              <h2>Menu structure</h2>
            </div>
            <div className="inside">
              <p className="description">Use the arrows to reorder. Indent an item to make it a sub-item of the one above.</p>
              <ul style={{ listStyle: "none", padding: 0, margin: 0, maxWidth: 560 }}>
                {items.map((it, i) => (
                  <li key={i} style={{ marginLeft: it.depth * 30, marginBottom: 6, border: "1px solid #dcdcde", background: "#f6f7f7", padding: "6px 8px" }}>
                    <div style={{ display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap" }}>
                      <input type="text" value={it.label} aria-label="Navigation label" onChange={(e) => setItems(items.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))} style={{ flex: 1, minWidth: 120 }} />
                      <input type="text" value={it.href} aria-label="URL" onChange={(e) => setItems(items.map((x, j) => (j === i ? { ...x, href: e.target.value } : x)))} style={{ flex: 1, minWidth: 120 }} />
                      <button type="button" className="button button-small" aria-label="Move up" onClick={() => move(i, -1)}>↑</button>
                      <button type="button" className="button button-small" aria-label="Move down" onClick={() => move(i, 1)}>↓</button>
                      <button
                        type="button"
                        className="button button-small"
                        disabled={i === 0}
                        onClick={() => setItems(items.map((x, j) => (j === i ? { ...x, depth: (x.depth ? 0 : 1) as 0 | 1 } : x)))}
                      >
                        {it.depth ? "Outdent" : "Indent"}
                      </button>
                      <button type="button" className="button-link-delete" onClick={() => setItems(items.filter((_, j) => j !== i))}>
                        Remove
                      </button>
                    </div>
                  </li>
                ))}
                {!items.length && <li className="description">Add menu items from the column on the left.</li>}
              </ul>
            </div>
            <div id="major-publishing-actions">
              <span />
              <button
                type="button"
                className="button button-primary"
                disabled={pending}
                onClick={() =>
                  start(async () => {
                    await saveSettings({ [loc === "primary" ? "menu_primary" : "menu_footer"]: JSON.stringify(nest(items)) });
                    setSaved(true);
                  })
                }
              >
                Save Menu
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
