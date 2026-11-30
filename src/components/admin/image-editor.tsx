"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { deleteMedia, saveEditedImage, updateMedia } from "@/app/admin/(dash)/media/actions";
import type { LibraryItem } from "@/lib/media";

type Crop = { x: number; y: number; w: number; h: number }; // 0..1 of the rotated image

/** Attachment details with WordPress' "Edit Image" tools: rotate, flip, crop and scale. */
export function AttachmentEditor({ item }: { item: LibraryItem }) {
  const router = useRouter();
  const [fields, setFields] = useState({ alt: item.alt, title: item.title, caption: item.caption });
  const [saved, setSaved] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [rot, setRot] = useState(0);
  const [flipH, setFlipH] = useState(false);
  const [flipV, setFlipV] = useState(false);
  const [crop, setCrop] = useState<Crop>({ x: 0, y: 0, w: 1, h: 1 });
  const [scale, setScale] = useState(100);
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [pending, start] = useTransition();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drag = useRef<{ x: number; y: number } | null>(null);
  const isImage = item.mime.startsWith("image/");

  useEffect(() => {
    if (!editing) return;
    const i = new Image();
    i.crossOrigin = "anonymous";
    i.onload = () => setImg(i);
    i.src = item.url;
  }, [editing, item.url]);

  // Draws the rotated/flipped image (full) to the preview canvas, with the crop box overlay.
  useEffect(() => {
    const c = canvasRef.current;
    if (!c || !img) return;
    const swap = rot % 180 !== 0;
    const W = swap ? img.naturalHeight : img.naturalWidth;
    const H = swap ? img.naturalWidth : img.naturalHeight;
    const k = Math.min(1, 640 / W, 480 / H);
    c.width = Math.round(W * k);
    c.height = Math.round(H * k);
    const ctx = c.getContext("2d")!;
    ctx.save();
    ctx.translate(c.width / 2, c.height / 2);
    ctx.rotate((rot * Math.PI) / 180);
    ctx.scale(flipH ? -1 : 1, flipV ? -1 : 1);
    ctx.drawImage(img, (-img.naturalWidth * k) / 2, (-img.naturalHeight * k) / 2, img.naturalWidth * k, img.naturalHeight * k);
    ctx.restore();
    ctx.fillStyle = "rgba(0,0,0,.5)";
    const { x, y, w, h } = crop;
    ctx.fillRect(0, 0, c.width, y * c.height);
    ctx.fillRect(0, (y + h) * c.height, c.width, c.height);
    ctx.fillRect(0, y * c.height, x * c.width, h * c.height);
    ctx.fillRect((x + w) * c.width, y * c.height, c.width, h * c.height);
    ctx.strokeStyle = "#fff";
    ctx.setLineDash([4, 4]);
    ctx.strokeRect(x * c.width, y * c.height, w * c.width, h * c.height);
  }, [img, rot, flipH, flipV, crop]);

  const pos = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return { x: Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), y: Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)) };
  };

  function render(): Promise<Blob | null> {
    if (!img) return Promise.resolve(null);
    const swap = rot % 180 !== 0;
    const W = swap ? img.naturalHeight : img.naturalWidth;
    const H = swap ? img.naturalWidth : img.naturalHeight;
    const full = document.createElement("canvas");
    full.width = W;
    full.height = H;
    const f = full.getContext("2d")!;
    f.translate(W / 2, H / 2);
    f.rotate((rot * Math.PI) / 180);
    f.scale(flipH ? -1 : 1, flipV ? -1 : 1);
    f.drawImage(img, -img.naturalWidth / 2, -img.naturalHeight / 2);
    const out = document.createElement("canvas");
    const s = scale / 100;
    out.width = Math.max(1, Math.round(crop.w * W * s));
    out.height = Math.max(1, Math.round(crop.h * H * s));
    out.getContext("2d")!.drawImage(full, crop.x * W, crop.y * H, crop.w * W, crop.h * H, 0, 0, out.width, out.height);
    const type = item.mime === "image/png" ? "image/png" : "image/jpeg";
    return new Promise((res) => out.toBlob(res, type, 0.9));
  }

  const resetEdits = () => {
    setRot(0);
    setFlipH(false);
    setFlipV(false);
    setCrop({ x: 0, y: 0, w: 1, h: 1 });
    setScale(100);
  };

  return (
    <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr) 320px", gap: 24, marginTop: 12 }}>
      <div style={{ background: "#fff", border: "1px solid #c3c4c7", padding: 16, textAlign: "center" }}>
        {editing ? (
          <>
            <div className="quicktags-toolbar" style={{ justifyContent: "center", marginBottom: 10 }}>
              <button type="button" onClick={() => setRot((r) => (r + 270) % 360)}>⟲ Rotate left</button>
              <button type="button" onClick={() => setRot((r) => (r + 90) % 360)}>⟳ Rotate right</button>
              <button type="button" onClick={() => setFlipH(!flipH)}>⇋ Flip horizontal</button>
              <button type="button" onClick={() => setFlipV(!flipV)}>⇵ Flip vertical</button>
              <button type="button" onClick={() => setCrop({ x: 0, y: 0, w: 1, h: 1 })}>Clear crop</button>
            </div>
            <canvas
              ref={canvasRef}
              style={{ maxWidth: "100%", cursor: "crosshair", touchAction: "none" }}
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                drag.current = pos(e);
              }}
              onPointerMove={(e) => {
                if (!drag.current) return;
                const p = pos(e);
                const s = drag.current;
                const w = Math.abs(p.x - s.x);
                const h = Math.abs(p.y - s.y);
                if (w > 0.02 && h > 0.02) setCrop({ x: Math.min(s.x, p.x), y: Math.min(s.y, p.y), w, h });
              }}
              onPointerUp={() => (drag.current = null)}
            />
            <p className="description">Drag on the image to select the area to keep.</p>
            <div style={{ display: "flex", gap: 12, justifyContent: "center", alignItems: "center", flexWrap: "wrap" }}>
              <label>
                Scale{" "}
                <input type="number" min={5} max={100} value={scale} onChange={(e) => setScale(Number(e.target.value) || 100)} className="small-text" />%
              </label>
              <button type="button" className="button" onClick={() => (setEditing(false), resetEdits())}>
                Cancel
              </button>
              <button
                type="button"
                className="button button-primary"
                disabled={pending || !img}
                onClick={() =>
                  start(async () => {
                    const blob = await render();
                    if (!blob) return;
                    const fd = new FormData();
                    fd.set("id", item.id);
                    fd.set("file", blob);
                    const r = await saveEditedImage(fd);
                    if (r.error) return setSaved(r.error);
                    router.push(`/admin/media/${r.id}/?edited=1`);
                  })
                }
              >
                Save edits
              </button>
            </div>
          </>
        ) : isImage ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={item.url} alt={item.alt} style={{ maxWidth: "100%", maxHeight: 520 }} />
            <p>
              <button type="button" className="button" onClick={() => setEditing(true)}>
                Edit Image
              </button>
            </p>
          </>
        ) : (
          <p>
            <a href={item.url} target="_blank">
              {item.filename}
            </a>
          </p>
        )}
      </div>
      <div>
        <div className="postbox">
          <div className="postbox-header">
            <h2>Attachment details</h2>
          </div>
          <div className="inside">
            <p>
              <b>File name:</b> {item.filename}
              <br />
              <b>File type:</b> {item.mime}
              <br />
              <b>File size:</b> {Math.round(item.size / 1024)} KB
              <br />
              <b>Uploaded on:</b> {new Date(item.createdAt).toLocaleDateString("en-US", { dateStyle: "medium" })}
            </p>
            <label style={{ display: "block", fontWeight: 600 }}>
              Alternative Text
              <textarea className="large-text" rows={2} value={fields.alt} onChange={(e) => setFields({ ...fields, alt: e.target.value })} />
            </label>
            <p className="description">Describe the purpose of the image. Leave empty if the image is purely decorative.</p>
            <label style={{ display: "block", fontWeight: 600, marginTop: 8 }}>
              Title
              <input type="text" className="large-text" value={fields.title} onChange={(e) => setFields({ ...fields, title: e.target.value })} />
            </label>
            <label style={{ display: "block", fontWeight: 600, marginTop: 8 }}>
              Caption
              <textarea className="large-text" rows={2} value={fields.caption} onChange={(e) => setFields({ ...fields, caption: e.target.value })} />
            </label>
            <label style={{ display: "block", fontWeight: 600, marginTop: 8 }}>
              File URL
              <input type="text" className="large-text" readOnly value={item.url} onFocus={(e) => e.currentTarget.select()} />
            </label>
            {saved && <p style={{ color: "#00a32a" }}>{saved}</p>}
            <p style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <button
                type="button"
                className="button-link-delete"
                onClick={() =>
                  confirm("You are about to permanently delete this item from your site. This action cannot be undone.") &&
                  start(async () => {
                    await deleteMedia([item.id]);
                    router.push("/admin/media/");
                  })
                }
              >
                Delete permanently
              </button>
              <button
                type="button"
                className="button button-primary"
                disabled={pending}
                onClick={() =>
                  start(async () => {
                    await updateMedia(item.id, fields);
                    setSaved("Media file updated.");
                    router.refresh();
                  })
                }
              >
                Update
              </button>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
