"use client";

import { useMemo, useRef, useState } from "react";
import type { LibraryItem } from "@/lib/media";
import { uploadFile } from "./upload";

/** The "Add Media" / "Set featured image" dialog. */
export function MediaModal({
  items: initial,
  title = "Add Media",
  button = "Insert into post",
  multiple = false,
  onSelect,
  onClose,
}: {
  items: LibraryItem[];
  title?: string;
  button?: string;
  multiple?: boolean;
  onSelect: (items: LibraryItem[]) => void;
  onClose: () => void;
}) {
  const [items, setItems] = useState(initial);
  const [tab, setTab] = useState<"library" | "upload">("library");
  const [selected, setSelected] = useState<string[]>([]);
  const [q, setQ] = useState("");
  const [progress, setProgress] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const shown = useMemo(
    () => items.filter((i) => i.mime.startsWith("image/") && (!q || `${i.filename} ${i.title} ${i.alt}`.toLowerCase().includes(q.toLowerCase()))),
    [items, q],
  );
  const current = items.find((i) => i.id === selected[selected.length - 1]);

  async function onFiles(files: FileList | null) {
    if (!files?.length) return;
    setError(null);
    const added: LibraryItem[] = [];
    for (const f of Array.from(files)) {
      try {
        setProgress(`Uploading ${f.name}…`);
        added.push(await uploadFile(f, (p) => setProgress(`Uploading ${f.name}… ${p}%`)));
      } catch (e) {
        setError(e instanceof Error ? e.message : "Upload failed.");
      }
    }
    setProgress(null);
    setItems((prev) => [...added, ...prev]);
    setSelected(added.map((a) => a.id).slice(multiple ? 0 : -1));
    setTab("library");
  }

  const toggle = (id: string) =>
    setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : multiple ? [...s, id] : [id]));

  return (
    <>
      <div className="media-modal-backdrop" onClick={onClose} />
      <div className="media-modal" role="dialog" aria-modal aria-label={title}>
        <div className="media-modal-title">
          <h1>{title}</h1>
          <button type="button" className="button-link" style={{ fontSize: 22, textDecoration: "none" }} onClick={onClose} aria-label="Close dialog">
            ×
          </button>
        </div>
        <div style={{ display: "flex", gap: 0, borderBottom: "1px solid #dcdcde", padding: "0 16px" }}>
          {(["upload", "library"] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              style={{ border: 0, background: "none", padding: "12px 10px", cursor: "pointer", borderBottom: tab === t ? "4px solid #2271b1" : "4px solid transparent", fontWeight: tab === t ? 600 : 400, fontSize: 14 }}
            >
              {t === "upload" ? "Upload files" : "Media Library"}
            </button>
          ))}
        </div>
        {tab === "upload" ? (
          <div style={{ flex: 1, padding: 16 }}>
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
              <button type="button" className="button button-large" onClick={() => fileRef.current?.click()}>
                Select Files
              </button>
              <p className="description">Maximum upload file size: 64 MB.</p>
              <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={(e) => onFiles(e.target.files)} />
              {progress && <p>{progress}</p>}
              {error && <p style={{ color: "#d63638" }}>{error}</p>}
            </div>
          </div>
        ) : (
          <div className="media-modal-content">
            <div>
              <div style={{ display: "flex", justifyContent: "flex-end", paddingTop: 12 }}>
                <input type="search" placeholder="Search media" value={q} onChange={(e) => setQ(e.target.value)} />
              </div>
              <div className="media-grid">
                {shown.map((m) => (
                  <button
                    type="button"
                    key={m.id}
                    className={`attachment ${selected.includes(m.id) ? "selected" : ""}`}
                    onClick={() => toggle(m.id)}
                    title={m.filename}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={m.url} alt={m.alt} loading="lazy" />
                    {selected.includes(m.id) && <span className="check">✓</span>}
                  </button>
                ))}
              </div>
              {!shown.length && <p className="description" style={{ marginTop: 20 }}>No media items found.</p>}
            </div>
            <div className="media-sidebar">
              {current ? (
                <>
                  <h3 style={{ margin: "0 0 8px", fontSize: 12, textTransform: "uppercase", color: "#646970" }}>Attachment details</h3>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={current.url} alt="" style={{ maxWidth: 120, maxHeight: 120 }} />
                  <p style={{ fontWeight: 600, wordBreak: "break-all" }}>{current.filename}</p>
                  <p className="description">{Math.round(current.size / 1024)} KB</p>
                  <p className="description">
                    Alt text: <em>{current.alt || "not set"}</em>
                  </p>
                  <p className="description">Edit alt text, caption and crop in Media › Library.</p>
                </>
              ) : (
                <p className="description">Select an image to see its details.</p>
              )}
            </div>
          </div>
        )}
        <div className="media-modal-toolbar">
          {multiple && <span className="description">{selected.length} selected</span>}
          <button
            type="button"
            className="button button-primary button-large"
            disabled={!selected.length}
            onClick={() => onSelect(selected.map((id) => items.find((i) => i.id === id)!).filter(Boolean))}
          >
            {button}
          </button>
        </div>
      </div>
    </>
  );
}
