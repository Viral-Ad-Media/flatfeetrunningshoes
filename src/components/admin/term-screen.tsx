"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState, useEffect, useRef, useState, useTransition } from "react";

type State = { ok?: boolean; error?: string; message?: string };
export type TermRow = { id: string; name: string; slug: string; description: string; count: number; depth: number; viewUrl: string; filterUrl: string; protected?: boolean };

/** Categories and Tags screens: "Add New" form on the left, list table with bulk delete on the right. */
export function TermScreen({
  kind,
  rows,
  parents,
  save,
  remove,
}: {
  kind: "category" | "tag";
  rows: TermRow[];
  parents?: { path: string; title: string; depth: number }[];
  save: (prev: State, form: FormData) => Promise<State>;
  remove: (ids: string[]) => Promise<{ ok?: boolean; error?: string }>;
}) {
  const router = useRouter();
  const [state, action, pending] = useActionState(save, {});
  const [selected, setSelected] = useState<string[]>([]);
  const [bulk, setBulk] = useState("");
  const [busy, start] = useTransition();
  const [q, setQ] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const formRef = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.ok) {
      formRef.current?.reset();
      router.refresh();
    }
  }, [state, router]);
  const label = kind === "category" ? "Category" : "Tag";
  const shown = rows.filter((r) => !q || r.name.toLowerCase().includes(q.toLowerCase()));
  const del = (ids: string[]) =>
    start(async () => {
      const r = await remove(ids);
      setErr(r.error ?? null);
      setSelected([]);
      router.refresh();
    });

  return (
    <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 35%) minmax(0, 1fr)", gap: 24, marginTop: 12 }} className="col-wrap">
      <div>
        <h2 style={{ fontSize: 16, fontWeight: 600 }}>Add New {label}</h2>
        {state.error && (
          <div className="notice notice-error">
            <p>{state.error}</p>
          </div>
        )}
        {state.ok && (
          <div className="notice notice-success">
            <p>{state.message}</p>
          </div>
        )}
        <form action={action} ref={formRef}>
          <div className="form-field" style={{ marginBottom: 14 }}>
            <label htmlFor="tag-name" style={{ display: "block", fontWeight: 600 }}>
              Name
            </label>
            <input id="tag-name" name="name" type="text" className="large-text" required />
            <p className="description">The name is how it appears on your site.</p>
          </div>
          {kind === "category" && (
            <>
              <div className="form-field" style={{ marginBottom: 14 }}>
                <label htmlFor="tag-slug" style={{ display: "block", fontWeight: 600 }}>
                  Slug
                </label>
                <input id="tag-slug" name="slug" type="text" className="large-text" />
                <p className="description">The “slug” is the URL-friendly version of the name. It is usually all lowercase and contains only letters, numbers, and hyphens.</p>
              </div>
              <div className="form-field" style={{ marginBottom: 14 }}>
                <label htmlFor="parent" style={{ display: "block", fontWeight: 600 }}>
                  Parent Category
                </label>
                <select id="parent" name="parent">
                  <option value="">None</option>
                  {parents?.map((p) => (
                    <option key={p.path} value={p.path}>
                      {"   ".repeat(p.depth)}
                      {p.title}
                    </option>
                  ))}
                </select>
              </div>
            </>
          )}
          <div className="form-field" style={{ marginBottom: 14 }}>
            <label htmlFor="tag-description" style={{ display: "block", fontWeight: 600 }}>
              Description
            </label>
            <textarea id="tag-description" name="description" rows={5} className="large-text" />
            <p className="description">{kind === "category" ? "Shown as the intro on the category page." : "The description is not prominent by default; however, some themes may show it."}</p>
          </div>
          <button className="button button-primary" disabled={pending}>
            Add New {label}
          </button>
        </form>
      </div>
      <div>
        <div style={{ display: "flex", justifyContent: "flex-end", gap: 4 }}>
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} aria-label={`Search ${label}`} />
          <button type="button" className="button">
            Search {kind === "category" ? "Categories" : "Tags"}
          </button>
        </div>
        {err && (
          <div className="notice notice-error">
            <p>{err}</p>
          </div>
        )}
        <div className="tablenav top">
          <div className="actions">
            <select value={bulk} onChange={(e) => setBulk(e.target.value)} aria-label="Bulk actions">
              <option value="">Bulk actions</option>
              <option value="delete">Delete</option>
            </select>
            <button
              type="button"
              className="button"
              disabled={busy || bulk !== "delete" || !selected.length}
              onClick={() => confirm(`Delete ${selected.length} ${kind === "category" ? "categories" : "tags"}?`) && del(selected)}
            >
              Apply
            </button>
          </div>
          <div className="tablenav-pages">{rows.length} items</div>
        </div>
        <table className="wp-list-table widefat fixed striped">
          <thead>
            <tr>
              <td className="check-column">
                <input type="checkbox" aria-label="Select all" checked={shown.length > 0 && selected.length === shown.length} onChange={(e) => setSelected(e.target.checked ? shown.map((r) => r.id) : [])} />
              </td>
              <th>Name</th>
              <th>Description</th>
              <th>Slug</th>
              <th style={{ width: 70, textAlign: "center" }}>Count</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((r) => (
              <tr key={r.id}>
                <th className="check-column">
                  {!r.protected && (
                    <input type="checkbox" aria-label={`Select ${r.name}`} checked={selected.includes(r.id)} onChange={(e) => setSelected(e.target.checked ? [...selected, r.id] : selected.filter((x) => x !== r.id))} />
                  )}
                </th>
                <td>
                  <strong>
                    <Link className="row-title" href={`/admin/${kind === "category" ? "categories" : "tags"}/${encodeURIComponent(r.id)}/`}>
                      {"— ".repeat(r.depth)}
                      {r.name}
                    </Link>
                  </strong>
                  <div className="row-actions">
                    <span>
                      <Link href={`/admin/${kind === "category" ? "categories" : "tags"}/${encodeURIComponent(r.id)}/`}>Edit</Link>
                    </span>
                    {!r.protected && (
                      <span className="delete">
                        <button type="button" onClick={() => confirm(`Delete “${r.name}”?`) && del([r.id])}>
                          Delete
                        </button>
                      </span>
                    )}
                    <span>
                      <a href={r.viewUrl} target="_blank">
                        View
                      </a>
                    </span>
                  </div>
                </td>
                <td>{r.description || <span aria-hidden>—</span>}</td>
                <td>{r.slug}</td>
                <td style={{ textAlign: "center" }}>
                  <Link href={r.filterUrl}>{r.count}</Link>
                </td>
              </tr>
            ))}
            {!shown.length && (
              <tr className="no-items">
                <td colSpan={5}>No {kind === "category" ? "categories" : "tags"} found.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/** Single-term edit form (Edit Category / Edit Tag). */
export function TermEditForm({
  kind,
  initial,
  parents,
  save,
}: {
  kind: "category" | "tag";
  initial: { name: string; slug: string; description: string; parent?: string };
  parents?: { path: string; title: string; depth: number }[];
  save: (prev: State, form: FormData) => Promise<State>;
}) {
  const [state, action, pending] = useActionState(save, {});
  return (
    <form action={action}>
      {state.error && (
        <div className="notice notice-error">
          <p>{state.error}</p>
        </div>
      )}
      {state.ok && (
        <div className="notice notice-success">
          <p>{state.message}</p>
        </div>
      )}
      <table className="form-table" role="presentation">
        <tbody>
          <tr>
            <th>
              <label htmlFor="name">Name</label>
            </th>
            <td>
              <input id="name" name="name" type="text" className="regular-text" defaultValue={initial.name} required />
            </td>
          </tr>
          {kind === "category" && (
            <>
              <tr>
                <th>
                  <label htmlFor="slug">Slug</label>
                </th>
                <td>
                  <input id="slug" name="slug" type="text" className="regular-text" defaultValue={initial.slug} />
                  <p className="description">Changing the slug changes the category page URL. Add a redirect under Rank Math › Redirections.</p>
                </td>
              </tr>
              <tr>
                <th>
                  <label htmlFor="parent">Parent Category</label>
                </th>
                <td>
                  <select id="parent" name="parent" defaultValue={initial.parent ?? ""}>
                    <option value="">None</option>
                    {parents?.map((p) => (
                      <option key={p.path} value={p.path}>
                        {"   ".repeat(p.depth)}
                        {p.title}
                      </option>
                    ))}
                  </select>
                </td>
              </tr>
            </>
          )}
          <tr>
            <th>
              <label htmlFor="description">Description</label>
            </th>
            <td>
              <textarea id="description" name="description" rows={5} className="large-text" defaultValue={initial.description} />
            </td>
          </tr>
        </tbody>
      </table>
      <p className="submit" style={{ display: "flex", gap: 12, alignItems: "center" }}>
        <button className="button button-primary" disabled={pending}>
          Update
        </button>
        <Link href={kind === "category" ? "/admin/categories/" : "/admin/tags/"}>← Back to {kind === "category" ? "Categories" : "Tags"}</Link>
      </p>
    </form>
  );
}
