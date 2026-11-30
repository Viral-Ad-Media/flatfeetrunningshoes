"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { deleteMedia } from "@/app/admin/(dash)/media/actions";
import type { LibraryItem } from "@/lib/media";
import { uploadFile } from "./upload";

export function MediaUploader({ onDone }: { onDone?: () => void }) {
  const router = useRouter();
  const ref = useRef<HTMLInputElement>(null);
  const [log, setLog] = useState<string[]>([]);
  async function onFiles(files: FileList | null) {
    if (!files) return;
    for (const f of Array.from(files)) {
      setLog((l) => [...l, `${f.name}: uploading…`]);
      try {
        await uploadFile(f, (p) => setLog((l) => [...l.slice(0, -1), `${f.name}: ${p}%`]));
        setLog((l) => [...l.slice(0, -1), `${f.name}: done`]);
      } catch (e) {
        setLog((l) => [...l.slice(0, -1), `${f.name}: ${e instanceof Error ? e.message : "failed"}`]);
      }
    }
    router.refresh();
    onDone?.();
  }
  return (
    <div
      className="uploader-inline"
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        onFiles(e.dataTransfer.files);
      }}
    >
      <h2>Drop files to upload</h2>
      <p>or</p>
      <button type="button" className="button button-large" onClick={() => ref.current?.click()}>
        Select Files
      </button>
      <p className="description">Maximum upload file size: 64 MB. Large files are sent in pieces.</p>
      <input ref={ref} type="file" multiple accept="image/*,video/mp4,video/webm,application/pdf" hidden onChange={(e) => onFiles(e.target.files)} />
      {log.length > 0 && (
        <ul style={{ textAlign: "left", maxWidth: 480, margin: "12px auto 0" }}>
          {log.map((l, i) => (
            <li key={i}>{l}</li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function MediaLibrary({ items }: { items: LibraryItem[] }) {
  const router = useRouter();
  const [upload, setUpload] = useState(false);
  const [bulk, setBulk] = useState(false);
  const [sel, setSel] = useState<string[]>([]);
  const [q, setQ] = useState("");
  const [type, setType] = useState("all");
  const [pending, start] = useTransition();
  const shown = items.filter(
    (i) =>
      (type === "all" || i.mime.startsWith(type) || (type === "unattached" && false)) &&
      (!q || `${i.filename} ${i.title} ${i.alt}`.toLowerCase().includes(q.toLowerCase())),
  );
  return (
    <>
      <button type="button" className="page-title-action" onClick={() => setUpload(!upload)}>
        Add New Media File
      </button>
      <hr className="wp-header-end" />
      {upload && <MediaUploader />}
      <div className="tablenav" style={{ background: "#fff", border: "1px solid #c3c4c7", padding: "8px 10px", marginTop: 12 }}>
        <div className="actions">
          <select value={type} onChange={(e) => setType(e.target.value)} aria-label="Filter by type">
            <option value="all">All media items</option>
            <option value="image/">Images</option>
            <option value="video/">Video</option>
            <option value="application/pdf">Documents</option>
          </select>
          {bulk ? (
            <>
              <button
                type="button"
                className="button button-primary"
                disabled={!sel.length || pending}
                onClick={() =>
                  confirm(`You are about to permanently delete ${sel.length} items. This cannot be undone.`) &&
                  start(async () => {
                    await deleteMedia(sel);
                    setSel([]);
                    setBulk(false);
                    router.refresh();
                  })
                }
              >
                Delete permanently
              </button>
              <button type="button" className="button" onClick={() => (setBulk(false), setSel([]))}>
                Cancel
              </button>
            </>
          ) : (
            <button type="button" className="button" onClick={() => setBulk(true)}>
              Bulk select
            </button>
          )}
        </div>
        <div style={{ marginLeft: "auto" }}>
          <input type="search" placeholder="Search media" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search media" />
        </div>
      </div>
      <div className="media-grid">
        {shown.map((m) =>
          bulk ? (
            <button
              key={m.id}
              type="button"
              className={`attachment ${sel.includes(m.id) ? "selected" : ""}`}
              onClick={() => setSel(sel.includes(m.id) ? sel.filter((x) => x !== m.id) : [...sel, m.id])}
            >
              {m.mime.startsWith("image/") ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={m.url} alt={m.alt} loading="lazy" />
              ) : (
                <span style={{ padding: 10 }}>{m.filename}</span>
              )}
              {sel.includes(m.id) && <span className="check">✓</span>}
            </button>
          ) : (
            <Link key={m.id} href={`/admin/media/${m.id}/`} className="attachment" title={m.filename}>
              {m.mime.startsWith("image/") ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={m.url} alt={m.alt} loading="lazy" />
              ) : (
                <span style={{ padding: 10, display: "block" }}>{m.filename}</span>
              )}
            </Link>
          ),
        )}
      </div>
      <p className="description" style={{ textAlign: "center", marginTop: 16 }}>
        Showing {shown.length} of {items.length} media items
      </p>
    </>
  );
}
