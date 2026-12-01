"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { bulkEditPosts, deleteItems, restoreItems, trashItems, type ItemType } from "@/app/admin/(dash)/content-actions";
import { ScoreBadge } from "./rank-math-panel";

export type ListRow = {
  id: string;
  title: string;
  slug: string;
  status: string;
  author: string;
  categories: { key: string; title: string }[];
  tags: string[];
  score: number | null;
  keyword: string;
  date: string;
  dateLabel: string;
  pillar: boolean;
};

const STATE: Record<string, string> = { draft: "Draft", pending: "Pending", trash: "" };

export function ContentList({
  type,
  rows,
  inTrash,
  categories,
}: {
  type: ItemType;
  rows: ListRow[];
  inTrash: boolean;
  categories: { key: string; title: string }[];
}) {
  const router = useRouter();
  const [selected, setSelected] = useState<string[]>([]);
  const [action, setAction] = useState("");
  const [bulkEdit, setBulkEdit] = useState(false);
  const [pending, start] = useTransition();
  const [edit, setEdit] = useState({ addCategories: [] as string[], removeCategories: [] as string[], addTags: "", removeTags: "", status: "" });

  const all = rows.length > 0 && selected.length === rows.length;
  const run = (fn: () => Promise<unknown>) =>
    start(async () => {
      await fn();
      setSelected([]);
      router.refresh();
    });

  function apply() {
    if (!selected.length) return;
    if (action === "trash") run(() => trashItems(type, selected));
    else if (action === "restore") run(() => restoreItems(type, selected));
    else if (action === "delete") {
      if (confirm("Delete the selected items permanently? This can't be undone.")) run(() => deleteItems(type, selected));
    } else if (action === "edit") setBulkEdit(true);
  }

  const split = (s: string) => s.split(",").map((x) => x.trim()).filter(Boolean);
  const cols = type === "post" ? 7 : 5;

  const head = (
    <tr>
      <td className="check-column">
        <input type="checkbox" aria-label="Select All" checked={all} onChange={(e) => setSelected(e.target.checked ? rows.map((r) => r.id) : [])} />
      </td>
      <th scope="col" style={{ width: "34%" }}>Title</th>
      <th scope="col" className="column-author">Author</th>
      {type === "post" && <th scope="col" className="column-categories">Categories</th>}
      {type === "post" && <th scope="col" className="column-tags">Tags</th>}
      <th scope="col" className="column-seo">SEO Details</th>
      <th scope="col" className="column-date">Date</th>
    </tr>
  );

  return (
    <>
      <div className="tablenav top">
        <div className="actions">
          <label htmlFor="bulk-action-selector-top" style={{ position: "absolute", left: -9999 }}>
            Select bulk action
          </label>
          <select id="bulk-action-selector-top" value={action} onChange={(e) => setAction(e.target.value)}>
            <option value="">Bulk actions</option>
            {inTrash ? (
              <>
                <option value="restore">Restore</option>
                <option value="delete">Delete permanently</option>
              </>
            ) : (
              <>
                {type === "post" && <option value="edit">Edit</option>}
                <option value="trash">Move to Trash</option>
              </>
            )}
          </select>
          <button type="button" className="button" disabled={pending || !action} onClick={apply}>
            Apply
          </button>
        </div>
        <div className="tablenav-pages">{rows.length} items</div>
      </div>

      {bulkEdit && (
        <div className="postbox" style={{ padding: 12 }}>
          <h2 style={{ margin: "0 0 10px", fontSize: 14 }}>Bulk Edit ({selected.length} posts)</h2>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 16 }}>
            <fieldset>
              <legend style={{ fontWeight: 600 }}>Add to categories</legend>
              <div className="tabs-panel" style={{ maxHeight: 160, overflow: "auto", border: "1px solid #dcdcde", padding: 6 }}>
                {categories.map((c) => (
                  <label key={c.key} style={{ display: "block" }}>
                    <input
                      type="checkbox"
                      checked={edit.addCategories.includes(c.key)}
                      onChange={(e) => setEdit({ ...edit, addCategories: e.target.checked ? [...edit.addCategories, c.key] : edit.addCategories.filter((k) => k !== c.key) })}
                    />{" "}
                    {c.title}
                  </label>
                ))}
              </div>
            </fieldset>
            <fieldset>
              <legend style={{ fontWeight: 600 }}>Remove from categories</legend>
              <div className="tabs-panel" style={{ maxHeight: 160, overflow: "auto", border: "1px solid #dcdcde", padding: 6 }}>
                {categories.map((c) => (
                  <label key={c.key} style={{ display: "block" }}>
                    <input
                      type="checkbox"
                      checked={edit.removeCategories.includes(c.key)}
                      onChange={(e) =>
                        setEdit({ ...edit, removeCategories: e.target.checked ? [...edit.removeCategories, c.key] : edit.removeCategories.filter((k) => k !== c.key) })
                      }
                    />{" "}
                    {c.title}
                  </label>
                ))}
              </div>
            </fieldset>
            <div>
              <label style={{ display: "block", fontWeight: 600 }}>
                Add tags
                <textarea className="large-text" rows={2} value={edit.addTags} onChange={(e) => setEdit({ ...edit, addTags: e.target.value })} placeholder="comma, separated" />
              </label>
              <label style={{ display: "block", fontWeight: 600, marginTop: 8 }}>
                Remove tags
                <textarea className="large-text" rows={2} value={edit.removeTags} onChange={(e) => setEdit({ ...edit, removeTags: e.target.value })} placeholder="comma, separated" />
              </label>
              <label style={{ display: "block", fontWeight: 600, marginTop: 8 }}>
                Status{" "}
                <select value={edit.status} onChange={(e) => setEdit({ ...edit, status: e.target.value })}>
                  <option value="">— No Change —</option>
                  <option value="published">Published</option>
                  <option value="pending">Pending Review</option>
                  <option value="draft">Draft</option>
                </select>
              </label>
            </div>
          </div>
          <p style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
            <button type="button" className="button" onClick={() => setBulkEdit(false)}>
              Cancel
            </button>
            <button
              type="button"
              className="button button-primary"
              disabled={pending}
              onClick={() =>
                run(async () => {
                  await bulkEditPosts(selected, { ...edit, addTags: split(edit.addTags), removeTags: split(edit.removeTags) });
                  setBulkEdit(false);
                  setEdit({ addCategories: [], removeCategories: [], addTags: "", removeTags: "", status: "" });
                })
              }
            >
              Update
            </button>
          </p>
        </div>
      )}

      <table className="wp-list-table widefat fixed striped">
        <thead>{head}</thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id}>
              <th scope="row" className="check-column">
                <input
                  type="checkbox"
                  aria-label={`Select ${r.title}`}
                  checked={selected.includes(r.id)}
                  onChange={(e) => setSelected(e.target.checked ? [...selected, r.id] : selected.filter((x) => x !== r.id))}
                />
              </th>
              <td>
                <strong>
                  {inTrash ? (
                    <span className="row-title">{r.title}</span>
                  ) : (
                    <Link className="row-title" href={`/admin/${type}s/${r.id}/`}>
                      {r.title}
                    </Link>
                  )}
                  {STATE[r.status] && <span className="post-state"> — {STATE[r.status]}</span>}
                  {r.pillar && <span className="post-state"> — Pillar</span>}
                </strong>
                <div className="row-actions">
                  {inTrash ? (
                    <>
                      <span>
                        <button type="button" onClick={() => run(() => restoreItems(type, [r.id]))}>
                          Restore
                        </button>
                      </span>
                      <span className="delete">
                        <button type="button" onClick={() => confirm("Delete permanently?") && run(() => deleteItems(type, [r.id]))}>
                          Delete Permanently
                        </button>
                      </span>
                    </>
                  ) : (
                    <>
                      <span>
                        <Link href={`/admin/${type}s/${r.id}/`}>Edit</Link>
                      </span>
                      <span className="trash">
                        <button type="button" onClick={() => run(() => trashItems(type, [r.id]))}>
                          Trash
                        </button>
                      </span>
                      <span>
                        {r.status === "published" ? (
                          <a href={`/${r.slug}/`} target="_blank">
                            View
                          </a>
                        ) : (
                          <a href={`/admin/preview/${type}/${r.id}/`} target="_blank">
                            Preview
                          </a>
                        )}
                      </span>
                    </>
                  )}
                </div>
              </td>
              <td className="column-author">{r.author}</td>
              {type === "post" && (
                <td className="column-categories">
                  {r.categories.map((c, i) => (
                    <span key={c.key}>
                      {i > 0 && ", "}
                      <Link href={`/admin/posts/?cat=${c.key}`}>{c.title}</Link>
                    </span>
                  ))}
                </td>
              )}
              {type === "post" && (
                <td className="column-tags">
                  {r.tags.length
                    ? r.tags.map((t, i) => (
                        <span key={t}>
                          {i > 0 && ", "}
                          <Link href={`/admin/posts/?tag=${encodeURIComponent(t)}`}>{t}</Link>
                        </span>
                      ))
                    : "—"}
                </td>
              )}
              <td className="column-seo">
                <ScoreBadge score={r.score} />
                <div className="description" style={{ fontSize: 12 }}>
                  {r.keyword ? (
                    <>
                      Keyword: <b>{r.keyword}</b>
                    </>
                  ) : (
                    "Focus keyword not set"
                  )}
                </div>
              </td>
              <td className="column-date">
                {r.dateLabel}
                <br />
                {r.date}
              </td>
            </tr>
          ))}
          {!rows.length && (
            <tr className="no-items">
              <td colSpan={cols}>No {type}s found{inTrash ? " in Trash" : ""}.</td>
            </tr>
          )}
        </tbody>
        <tfoot>{head}</tfoot>
      </table>
    </>
  );
}
