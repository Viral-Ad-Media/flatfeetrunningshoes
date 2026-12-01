"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { deleteProducts, saveProduct, type ProductInput } from "@/app/admin/(dash)/products/actions";
import type { LibraryItem } from "@/lib/media";
import { MediaModal } from "./media-modal";
import { ProductPreview } from "./product-preview";

export function ProductEditor({ id, initial, media }: { id: string | null; initial: Required<ProductInput>; media: LibraryItem[] }) {
  const router = useRouter();
  const [v, setV] = useState(initial);
  const [modal, setModal] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const set = <K extends keyof ProductInput>(k: K, val: Required<ProductInput>[K]) => setV((p) => ({ ...p, [k]: val }));
  const lines = (s: string) => s.split("\n").map((x) => x.trim()).filter(Boolean);
  const rating = Number(v.rating);

  return (
    <div className="wrap">
      <h1 className="wp-heading-inline">{id ? "Edit Affiliate Product" : "Add New Affiliate Product"}</h1>
      <hr className="wp-header-end" />
      {msg && (
        <div className={`notice notice-${msg.ok ? "success" : "error"}`}>
          <p>{msg.text}</p>
        </div>
      )}
      <div id="poststuff">
        <div id="post-body" className="columns-2" style={{ gridTemplateColumns: "minmax(0,1fr) minmax(0, 420px)" }}>
          <div>
            <div className="postbox">
              <div className="postbox-header">
                <h2>Product</h2>
              </div>
              <div className="inside">
                <table className="form-table" role="presentation">
                  <tbody>
                    <tr>
                      <th><label htmlFor="p-name">Product name</label></th>
                      <td><input id="p-name" type="text" className="large-text" value={v.name} onChange={(e) => set("name", e.target.value)} /></td>
                    </tr>
                    <tr>
                      <th><label htmlFor="p-url">Product URL</label></th>
                      <td>
                        <input id="p-url" type="url" className="large-text" placeholder="https://www.amazon.com/dp/…?tag=yourtag-20" value={v.url} onChange={(e) => set("url", e.target.value)} />
                        <p className="description">Your affiliate link. The image, name and button all link here, marked rel=&quot;sponsored nofollow&quot;.</p>
                      </td>
                    </tr>
                    <tr>
                      <th>Product image</th>
                      <td>
                        {v.image && (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={v.image} alt="" style={{ maxWidth: 160, maxHeight: 160, display: "block", marginBottom: 8, objectFit: "contain" }} />
                        )}
                        <button type="button" className="button" onClick={() => setModal(true)}>
                          {v.image ? "Replace image" : "Choose image"}
                        </button>{" "}
                        {v.image && (
                          <button type="button" className="button-link-delete" onClick={() => set("image", "")}>
                            Remove
                          </button>
                        )}
                        <input type="text" className="large-text" style={{ marginTop: 8 }} placeholder="…or paste an image URL" value={v.image} onChange={(e) => set("image", e.target.value)} aria-label="Image URL" />
                      </td>
                    </tr>
                    <tr>
                      <th><label htmlFor="p-alt">Image alt text</label></th>
                      <td><input id="p-alt" type="text" className="large-text" value={v.imageAlt} onChange={(e) => set("imageAlt", e.target.value)} /></td>
                    </tr>
                    <tr>
                      <th><label htmlFor="p-price">Price</label></th>
                      <td><input id="p-price" type="text" className="regular-text" placeholder="$49.95" value={v.price} onChange={(e) => set("price", e.target.value)} /></td>
                    </tr>
                    <tr>
                      <th><label htmlFor="p-rating">Rating (0-5)</label></th>
                      <td><input id="p-rating" type="number" step="0.1" min={0} max={5} className="small-text" value={v.rating} onChange={(e) => set("rating", e.target.value)} /></td>
                    </tr>
                    <tr>
                      <th><label htmlFor="p-badge">Badge</label></th>
                      <td><input id="p-badge" type="text" className="regular-text" placeholder="Best for flat feet" value={v.badge} onChange={(e) => set("badge", e.target.value)} /></td>
                    </tr>
                    <tr>
                      <th><label htmlFor="p-desc">Short description</label></th>
                      <td><textarea id="p-desc" className="large-text" rows={3} value={v.description} onChange={(e) => set("description", e.target.value)} /></td>
                    </tr>
                    <tr>
                      <th><label htmlFor="p-pros">Pros</label></th>
                      <td><textarea id="p-pros" className="large-text" rows={3} placeholder="One per line" value={v.pros} onChange={(e) => set("pros", e.target.value)} /></td>
                    </tr>
                    <tr>
                      <th><label htmlFor="p-cons">Cons</label></th>
                      <td><textarea id="p-cons" className="large-text" rows={3} placeholder="One per line" value={v.cons} onChange={(e) => set("cons", e.target.value)} /></td>
                    </tr>
                    <tr>
                      <th><label htmlFor="p-btn">Button text</label></th>
                      <td><input id="p-btn" type="text" className="regular-text" value={v.buttonText} onChange={(e) => set("buttonText", e.target.value)} /></td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>
          <div>
            <div className="postbox">
              <div className="postbox-header">
                <h2>Design</h2>
              </div>
              <div className="inside">
                <p style={{ fontWeight: 600, margin: "0 0 6px" }}>Layout</p>
                <div style={{ display: "flex", gap: 6 }}>
                  {(["card", "wide", "compact"] as const).map((l) => (
                    <button key={l} type="button" className={`button ${v.layout === l ? "button-primary" : ""}`} onClick={() => set("layout", l)}>
                      {l === "card" ? "Card" : l === "wide" ? "Wide" : "Compact"}
                    </button>
                  ))}
                </div>
                <p style={{ fontWeight: 600, margin: "12px 0 6px" }}>Accent colour</p>
                <div style={{ display: "flex", gap: 8 }}>
                  {([["coral", "#e5482d"], ["navy", "#123a63"], ["green", "#0f8a5f"]] as const).map(([a, c]) => (
                    <button
                      key={a}
                      type="button"
                      aria-label={a}
                      title={a}
                      onClick={() => set("accent", a)}
                      style={{ width: 32, height: 32, borderRadius: "50%", background: c, border: v.accent === a ? "3px solid #1d2327" : "3px solid #fff", boxShadow: "0 0 0 1px #c3c4c7", cursor: "pointer" }}
                    />
                  ))}
                </div>
                <p style={{ fontWeight: 600, margin: "16px 0 6px" }}>Live preview</p>
                <div className="product-preview">
                  <ProductPreview
                    p={{
                      id: id ?? "new",
                      name: v.name || "Product name",
                      image: v.image,
                      imageAlt: v.imageAlt,
                      url: v.url || "#",
                      badge: v.badge || undefined,
                      rating: v.rating !== "" && Number.isFinite(rating) ? Math.min(5, Math.max(0, rating)) : undefined,
                      price: v.price || undefined,
                      blurb: v.description || undefined,
                      pros: lines(v.pros),
                      cons: lines(v.cons),
                      buttonLabel: v.buttonText,
                      layout: v.layout,
                      accent: v.accent,
                    }}
                  />
                </div>
                {id && (
                  <>
                    <p style={{ fontWeight: 600, margin: "16px 0 6px" }}>Shortcode</p>
                    <input type="text" readOnly className="large-text" value={`[product id="${id}"]`} onFocus={(e) => e.currentTarget.select()} />
                    <p className="description">Paste on its own line in any post, or use the Affiliate Product button in the editor.</p>
                  </>
                )}
              </div>
              <div id="major-publishing-actions">
                {id ? (
                  <button
                    type="button"
                    className="submitdelete"
                    onClick={() =>
                      confirm("Delete this product? Posts that use it will stop showing it.") &&
                      start(async () => {
                        await deleteProducts([id]);
                        router.push("/admin/products/");
                      })
                    }
                  >
                    Delete
                  </button>
                ) : (
                  <Link href="/admin/products/">Cancel</Link>
                )}
                <button
                  type="button"
                  className="button button-primary button-large"
                  disabled={pending}
                  onClick={() =>
                    start(async () => {
                      const r = await saveProduct(id, v);
                      if (r.error) return setMsg({ ok: false, text: r.error });
                      setMsg({ ok: true, text: "Product saved." });
                      if (!id) router.replace(`/admin/products/${r.id}/`);
                      else router.refresh();
                    })
                  }
                >
                  {id ? "Update" : "Publish"}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
      {modal && (
        <MediaModal
          items={media}
          title="Product image"
          button="Use this image"
          onClose={() => setModal(false)}
          onSelect={(items) => {
            set("image", items[0].url);
            if (!v.imageAlt) set("imageAlt", items[0].alt || v.name);
            setModal(false);
          }}
        />
      )}
    </div>
  );
}
