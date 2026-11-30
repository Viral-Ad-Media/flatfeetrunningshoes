import type { AffiliateProduct } from "@/lib/affiliate-types";

const ACCENT = { coral: "#e5482d", navy: "#123a63", green: "#0f8a5f" } as const;

function Stars({ value }: { value: number }) {
  return (
    <span aria-label={`${value} out of 5 stars`} style={{ color: "#f5a623", letterSpacing: 1 }}>
      {"★★★★★".slice(0, Math.round(value))}
      <span style={{ color: "#d0d4d9" }}>{"★★★★★".slice(Math.round(value))}</span>
      <span style={{ color: "#646970", fontSize: 12, marginLeft: 4 }}>{value.toFixed(1)}</span>
    </span>
  );
}

/** Admin preview of how an affiliate product block will look in an article. */
export function ProductPreview({ p }: { p: AffiliateProduct }) {
  const accent = ACCENT[p.accent ?? "coral"];
  const layout = p.layout ?? "card";
  const img = p.image ? (
    <a href={p.url} rel="sponsored nofollow noopener" target="_blank" style={{ display: "block", flex: "none" }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={p.image}
        alt={p.imageAlt || p.name}
        style={{ width: layout === "compact" ? 72 : layout === "wide" ? 200 : "100%", height: layout === "compact" ? 72 : layout === "wide" ? 200 : 200, objectFit: "contain", background: "#fff", borderRadius: 10 }}
      />
    </a>
  ) : null;
  const button = (
    <a
      href={p.url}
      rel="sponsored nofollow noopener"
      target="_blank"
      style={{ display: "inline-block", background: accent, color: "#fff", padding: "10px 22px", borderRadius: 999, fontWeight: 600, textDecoration: "none", fontFamily: "sans-serif" }}
    >
      {p.buttonLabel || "Check price"}
    </a>
  );
  const box: React.CSSProperties = { position: "relative", border: `2px solid ${accent}22`, borderRadius: 16, background: "#fff", fontFamily: "Poppins, sans-serif", color: "#0f1f33", boxShadow: "0 4px 18px rgba(15,31,51,.08)" };
  const badge = p.badge ? (
    <span style={{ position: "absolute", top: -12, left: 16, background: accent, color: "#fff", fontSize: 12, fontWeight: 700, padding: "3px 10px", borderRadius: 999 }}>{p.badge}</span>
  ) : null;

  if (layout === "compact")
    return (
      <div style={{ ...box, display: "flex", alignItems: "center", gap: 14, padding: 14 }}>
        {badge}
        {img}
        <div style={{ flex: 1 }}>
          <div style={{ fontWeight: 700 }}>{p.name}</div>
          {p.rating !== undefined && <Stars value={p.rating} />}
          {p.price && <div style={{ color: accent, fontWeight: 700 }}>{p.price}</div>}
        </div>
        {button}
      </div>
    );

  const body = (
    <div style={{ flex: 1 }}>
      <div style={{ fontWeight: 700, fontSize: 20 }}>{p.name}</div>
      <div style={{ display: "flex", gap: 12, alignItems: "center", margin: "4px 0 8px" }}>
        {p.rating !== undefined && <Stars value={p.rating} />}
        {p.price && <span style={{ color: accent, fontWeight: 700 }}>{p.price}</span>}
      </div>
      {p.blurb && <p style={{ margin: "0 0 10px", color: "#5b6878", lineHeight: 1.6 }}>{p.blurb}</p>}
      {(p.pros?.length || p.cons?.length) ? (
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 12, fontSize: 14 }}>
          {p.pros?.length ? (
            <ul style={{ margin: 0, padding: 0, listStyle: "none" }}>
              {p.pros.map((x) => (
                <li key={x}>
                  <span style={{ color: "#0f8a5f" }}>✓</span> {x}
                </li>
              ))}
            </ul>
          ) : <span />}
          {p.cons?.length ? (
            <ul style={{ margin: 0, padding: 0, listStyle: "none" }}>
              {p.cons.map((x) => (
                <li key={x}>
                  <span style={{ color: "#d63638" }}>✕</span> {x}
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}
      {button}
    </div>
  );

  return layout === "wide" ? (
    <div style={{ ...box, display: "flex", gap: 20, padding: 20, alignItems: "center", flexWrap: "wrap" }}>
      {badge}
      {img}
      {body}
    </div>
  ) : (
    <div style={{ ...box, padding: 20, maxWidth: 360 }}>
      {badge}
      {img}
      <div style={{ marginTop: 14 }}>{body}</div>
    </div>
  );
}
