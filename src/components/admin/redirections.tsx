"use client";

import { useRouter } from "next/navigation";
import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import { deleteRedirects, saveRedirect, toggleRedirects } from "@/app/admin/(dash)/rank-math/redirections/actions";

export type RedirectItem = { id: string; source: string; destination: string; code: number; enabled: boolean; hits: number };

export function Redirections({ rows, builtIn }: { rows: RedirectItem[]; builtIn: [string, string][] }) {
  const router = useRouter();
  const [state, action, pending] = useActionState(saveRedirect.bind(null, null), {});
  const [sel, setSel] = useState<string[]>([]);
  const [busy, start] = useTransition();
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.ok) {
      form.current?.reset();
      router.refresh();
    }
  }, [state, router]);
  const run = (fn: () => Promise<unknown>) =>
    start(async () => {
      await fn();
      setSel([]);
      router.refresh();
    });
  return (
    <>
      <div className="postbox" style={{ marginTop: 12 }}>
        <div className="postbox-header">
          <h2>Add New Redirection</h2>
        </div>
        <div className="inside">
          {state.error && (
            <div className="notice notice-error">
              <p>{state.error}</p>
            </div>
          )}
          {state.ok && (
            <div className="notice notice-success">
              <p>Redirection saved.</p>
            </div>
          )}
          <form ref={form} action={action} style={{ display: "grid", gridTemplateColumns: "1fr 1fr auto auto", gap: 8, alignItems: "end" }}>
            <label>
              <b>Source URL</b>
              <input name="source" type="text" className="large-text" placeholder="/old-page/" required />
            </label>
            <label>
              <b>Destination URL</b>
              <input name="destination" type="text" className="large-text" placeholder="/new-page/ or https://…" required />
            </label>
            <label>
              <b>Type</b>
              <select name="code" defaultValue="301">
                <option value="301">301 Permanent Move</option>
                <option value="302">302 Temporary Move</option>
              </select>
            </label>
            <button className="button button-primary" disabled={pending}>
              Add Redirection
            </button>
          </form>
          <p className="description">Redirects apply to URLs that don&apos;t match a live post, page or category.</p>
        </div>
      </div>
      <div className="tablenav top">
        <div className="actions">
          <button type="button" className="button" disabled={!sel.length || busy} onClick={() => run(() => toggleRedirects(sel, true))}>Activate</button>
          <button type="button" className="button" disabled={!sel.length || busy} onClick={() => run(() => toggleRedirects(sel, false))}>Deactivate</button>
          <button type="button" className="button" disabled={!sel.length || busy} onClick={() => confirm("Delete the selected redirections?") && run(() => deleteRedirects(sel))}>Delete</button>
        </div>
        <div className="tablenav-pages">{rows.length} items</div>
      </div>
      <table className="wp-list-table widefat fixed striped">
        <thead>
          <tr>
            <td className="check-column">
              <input type="checkbox" aria-label="Select all" checked={rows.length > 0 && sel.length === rows.length} onChange={(e) => setSel(e.target.checked ? rows.map((r) => r.id) : [])} />
            </td>
            <th>From</th>
            <th>To</th>
            <th style={{ width: 70 }}>Type</th>
            <th style={{ width: 70 }}>Hits</th>
            <th style={{ width: 90 }}>Status</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id}>
              <th className="check-column">
                <input type="checkbox" aria-label={`Select ${r.source}`} checked={sel.includes(r.id)} onChange={(e) => setSel(e.target.checked ? [...sel, r.id] : sel.filter((x) => x !== r.id))} />
              </th>
              <td><code>{r.source}</code></td>
              <td style={{ wordBreak: "break-all" }}>{r.destination}</td>
              <td>{r.code}</td>
              <td>{r.hits}</td>
              <td>{r.enabled ? <span style={{ color: "#00a32a" }}>Active</span> : <span style={{ color: "#646970" }}>Inactive</span>}</td>
            </tr>
          ))}
          {!rows.length && (
            <tr className="no-items">
              <td colSpan={6}>No redirections yet.</td>
            </tr>
          )}
        </tbody>
      </table>
      <details style={{ marginTop: 16 }}>
        <summary style={{ cursor: "pointer", fontWeight: 600 }}>Built-in redirects from the WordPress migration ({builtIn.length})</summary>
        <p className="description">These are set in next.config.ts and always run first.</p>
        <table className="wp-list-table widefat fixed striped">
          <tbody>
            {builtIn.map(([a, b]) => (
              <tr key={a}>
                <td><code>{a}</code></td>
                <td>{b}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </>
  );
}
